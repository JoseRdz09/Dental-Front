import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronRight, X } from "lucide-react";
import { planAccessKey } from "../../plan-access/queries/planAccessQuery";
import { stripePlanChangesKey, stripePlanChangesQuery } from "../queries/stripePlanChangesQuery";
import { subscriptionSettingsKeys } from "../queries/subscriptionSettingsQuery";
import {
  confirmStripeUpgrade,
  discardStripeDowngrade,
  getStripeUpgrade,
  getSubscriptionBilling,
  quoteStripeUpgrade,
  scheduleStripeDowngrade,
} from "../services/subscriptionBillingService";
import type { StripeDowngrade, StripeInterval, StripeUpgrade } from "../types/subscriptionBilling";
import "../css/StripePlanChange.css";

const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", currencyDisplay: "code" });
const count = new Intl.NumberFormat("es-MX");
const dateTime = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeStyle: "short" });
const intervalLabel: Record<StripeInterval, string> = { month: "mes", year: "año" };
const limitLabels = {
  clinics: "Clínicas por organización",
  team_members: "Usuarios por clínica",
  patients: "Pacientes por clínica",
} as const;

interface Props {
  organizationId: number;
  canChange: boolean;
  pendingUpgrade: StripeUpgrade | null;
  pendingDowngrade: StripeDowngrade | null;
  busy: boolean;
}

export default function StripePlanChange({ organizationId, canChange, pendingUpgrade, pendingDowngrade, busy }: Props) {
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const radios = useId();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [notice, setNotice] = useState("");
  const billingKey = subscriptionSettingsKeys.billing(organizationId);
  const plansKey = stripePlanChangesKey(organizationId);

  const plansQuery = useQuery(stripePlanChangesQuery(organizationId, open && canChange,
    (signal) => getSubscriptionBilling(organizationId, signal, true)));
  const plans = plansQuery.data?.enabled ? plansQuery.data : undefined;
  const offers = [
    ...(plans?.upgrade_offers ?? []).map((offer) => ({ ...offer, direction: "up" as const })),
    ...(plans?.downgrade_offers ?? []).map((offer) => ({ ...offer, direction: "down" as const })),
  ];
  const target = offers.find(({ plan_id }) => plan_id === selected);

  async function refreshBilling(planApplied = false) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: billingKey, exact: true }),
      queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.movements(organizationId) }),
      queryClient.invalidateQueries({ queryKey: plansKey, exact: true, refetchType: "none" }),
      ...(planApplied ? [
        queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.organization(organizationId), exact: true }),
        queryClient.invalidateQueries({ queryKey: planAccessKey, predicate: ({ queryKey }) => queryKey[3] === organizationId }),
      ] : []),
    ]);
  }

  async function showUpgradeResult(result: StripeUpgrade) {
    setOpen(false);
    setNotice(result.status === "closed" ? "El cambio se cerró. Puedes elegir otro plan." : "");
    await refreshBilling(result.status === "applied");
  }

  const quote = useMutation({ mutationFn: (planId: number) => quoteStripeUpgrade(organizationId, planId), retry: false });
  const confirm = useMutation({
    mutationFn: (id: string) => confirmStripeUpgrade(organizationId, id),
    onSuccess: showUpgradeResult,
    onError: () => { quote.reset(); void refreshBilling(); },
    retry: false,
  });
  const check = useMutation({ mutationFn: (id: string) => getStripeUpgrade(organizationId, id), onSuccess: showUpgradeResult, retry: false });
  const schedule = useMutation({
    mutationFn: ({ planId, expected }: { planId: number; expected?: { amount: number; periodEnd: number } }) =>
      scheduleStripeDowngrade(organizationId, planId, expected),
    onSuccess: async () => { setOpen(false); await refreshBilling(); },
    onError: (failure) => {
      if (open && isAxiosError(failure) && failure.response?.status === 409) {
        setSelected(undefined);
        void plansQuery.refetch();
      }
      void refreshBilling();
    },
    retry: false,
  });
  const discard = useMutation({
    mutationFn: () => discardStripeDowngrade(organizationId),
    onSuccess: async () => { setNotice("El cambio programado se retiró."); await refreshBilling(); },
    retry: false,
  });

  const changing = confirm.isPending || schedule.isPending || discard.isPending;
  const working = changing || quote.isPending || check.isPending;
  const blocked = working || busy;
  const error = quote.error ?? confirm.error ?? check.error ?? schedule.error ?? discard.error;
  const errorText = isAxiosError<{ message?: string }>(error) ? error.response?.data.message : null;
  const quoteData = quote.data;
  const hasCharge = (quoteData?.amount ?? 0) > 0;
  const effectiveAt = plans?.change_at ? Date.parse(plans.change_at) : NaN;
  const canSubmit = !!target && canChange && plans?.can_change_plan && !plansQuery.isFetching && !plansQuery.isError && !blocked
    && (target.direction !== "down" || Number.isFinite(effectiveAt));

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    if (!element.open) element.showModal();
    return () => element.close();
  }, [open]);

  function openOptions() {
    setSelected(undefined);
    setNotice("");
    quote.reset();
    confirm.reset();
    check.reset();
    schedule.reset();
    discard.reset();
    setOpen(true);
  }

  function selectPlan(planId: number) {
    setSelected(planId);
    quote.reset();
    confirm.reset();
    schedule.reset();
  }

  function submitChange() {
    if (!canSubmit || !target) return;
    if (target.direction === "down") {
      schedule.mutate({
        planId: target.plan_id,
        expected: { amount: Math.round(Number(target.amount) * 100), periodEnd: Math.floor(effectiveAt / 1000) },
      });
    } else if (quoteData && Date.parse(quoteData.expires_at) > Date.now()) {
      confirm.mutate(quoteData.id);
    } else {
      quote.mutate(target.plan_id);
    }
  }

  const message = errorText ?? "No pudimos completar el cambio de plan. Intenta nuevamente.";

  return (
    <>
      {notice && <p role="status">{notice}</p>}
      {canChange && !pendingUpgrade && !pendingDowngrade && (
        <button className="billing-action" type="button" onClick={openOptions} disabled={blocked} aria-haspopup="dialog">
          <span className="billing-action__icon"><ArrowUpDown size={19} aria-hidden="true" /></span>
          <span><strong>Cambiar plan</strong><small>Consulta ofertas privadas y precios</small></span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
      {pendingUpgrade && (
        <div className="subscription-card__change-status">
          <strong>Aumento pendiente de pago</strong>
          <div className="subscription-card__change-actions">
            {pendingUpgrade.payment_url && <a className="subscription-card__pay" href={pendingUpgrade.payment_url} target="_blank" rel="noopener noreferrer">Completar pago</a>}
            {pendingUpgrade.can_retry && <button className="subscription-card__retry" type="button" disabled={blocked}
              onClick={() => confirm.mutate(pendingUpgrade.id)}>Reintentar cobro</button>}
            <button className="subscription-card__retry" type="button" disabled={blocked}
              onClick={() => check.mutate(pendingUpgrade.id)}>Verificar pago</button>
          </div>
        </div>
      )}
      {pendingDowngrade && (
        <div className="subscription-card__change-status">
          <strong>{pendingDowngrade.confirmed ? "Bajada programada" : "Bajada por confirmar"}</strong>
          <p>{pendingDowngrade.plan_name} · {money.format(pendingDowngrade.amount / 100)} · {dateTime.format(new Date(pendingDowngrade.effective_at))}</p>
          {pendingDowngrade.can_discard && (
            <div className="subscription-card__change-actions">
              {!pendingDowngrade.confirmed && <button className="subscription-card__retry" type="button" disabled={blocked}
                onClick={() => schedule.mutate({ planId: pendingDowngrade.plan_id })}>Reintentar programación</button>}
              <button className="subscription-card__retry" type="button" disabled={blocked}
                onClick={() => discard.mutate()}>Quitar cambio programado</button>
              <p>Para cancelar la renovación, primero retira el cambio programado.</p>
            </div>
          )}
        </div>
      )}
      {!open && error && <p role="alert">{message}</p>}
      {open && (
        <dialog ref={dialog} className="stripe-plan-dialog" aria-labelledby={titleId}
          onCancel={(event) => { event.preventDefault(); if (!changing) setOpen(false); }}>
          <header className="stripe-plan-dialog__header">
            <div>
              <h2 id={titleId}>Cambiar plan</h2>
              {plans?.current_plan_name && <p>Plan actual <strong>{plans.current_plan_name}</strong></p>}
            </div>
            <button className="stripe-plan-dialog__close" type="button" aria-label="Cerrar" disabled={changing}
              onClick={() => setOpen(false)}><X size={21} aria-hidden="true" /></button>
          </header>
          <div className="stripe-plan-dialog__body">
            {!canChange ? <p role="status">La suscripción cambió. Revisa su estado en Configuración.</p>
              : plansQuery.isFetching ? <p role="status">Cargando planes…</p>
                : plansQuery.isError ? (
                  <div className="stripe-plan-dialog__message">
                    <p role="alert">No pudimos cargar los planes.</p>
                    <button className="subscription-card__retry" type="button" onClick={() => void plansQuery.refetch()}>Reintentar</button>
                  </div>
                ) : !offers.length ? <p role="status">Por ahora no hay otros planes disponibles para tu periodo de cobro.</p>
                  : (
                    <fieldset className="stripe-plan-dialog__plans" disabled={blocked}>
                      <legend>Elige un plan</legend>
                      <div className="stripe-plan-dialog__grid">
                        {offers.map((offer) => (
                          <label className="stripe-plan-option" key={offer.plan_id}>
                            <input type="radio" name={radios} checked={selected === offer.plan_id} onChange={() => selectPlan(offer.plan_id)} />
                            <span className="stripe-plan-option__body">
                              <span className="stripe-plan-option__direction">{offer.direction === "up" ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
                                {offer.direction === "up" ? "Subir de plan" : "Bajar de plan"}</span>
                              {offer.offer_expires_on && <span className="stripe-plan-option__description">Oferta privada hasta el {offer.offer_expires_on}</span>}
                              <strong>{offer.name}</strong>
                              <span className="stripe-plan-option__price">{money.format(Number(offer.amount))} <small>/ {intervalLabel[offer.interval]}</small></span>
                              {offer.description && <span className="stripe-plan-option__description">{offer.description}</span>}
                              {offer.limits && (
                                <span className="stripe-plan-option__limits">
                                  {(Object.keys(limitLabels) as (keyof typeof limitLabels)[]).map((limit) => (
                                    <span className="stripe-plan-option__limit" key={limit}>
                                      <span>{limitLabels[limit]}</span>
                                      <strong>{offer.limits[limit] === null ? "Sin límite" : count.format(offer.limits[limit])}</strong>
                                    </span>
                                  ))}
                                </span>
                              )}
                              {offer.modules && (
                                <span className="stripe-plan-option__modules">
                                  <strong>Módulos incluidos</strong>
                                  {offer.modules.length > 0 ? (
                                    <span className="stripe-plan-option__tags">
                                      {offer.modules.map((module) => <span key={module}>{module}</span>)}
                                    </span>
                                  ) : <span className="stripe-plan-option__description">Sin módulos adicionales</span>}
                                </span>
                              )}
                              {selected === offer.plan_id && <Check className="stripe-plan-option__check" size={17} aria-hidden="true" />}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
            {target && canChange && (
              <div className="stripe-plan-dialog__summary" aria-live="polite">
                {target.direction === "down" ? (
                  <>
                    <strong>{plans?.change_at ? `Cambio el ${dateTime.format(new Date(plans.change_at))}` : "Cambio en la próxima renovación"}</strong>
                    <p>Hoy no hay cobro. Conservas tu plan actual hasta la próxima renovación, cuando se hará el cargo de {money.format(Number(target.amount))}.</p>
                  </>
                ) : quoteData ? (
                  <>
                    <dl className="stripe-plan-dialog__totals">
                      <div>
                        <dt>Cobro único de hoy</dt>
                        <dd>{money.format(quoteData.amount / 100)}</dd>
                      </div>
                      <div>
                        <dt>Próxima renovación</dt>
                        <dd>{money.format(quoteData.recurring_amount / 100)} <small>/ {intervalLabel[quoteData.interval]}</small></dd>
                      </div>
                    </dl>
                    {hasCharge ? (
                      <p>Al confirmar el cambio a <strong>{quoteData.plan_name}</strong>, intentaremos cobrar este importe de inmediato a tu tarjeta guardada. Es la diferencia entre ambos planes por el tiempo que queda de este periodo.</p>
                    ) : <p>El cambio de plan tiene un costo de {money.format(0)} durante el resto de este periodo.</p>}
                    {hasCharge && <p>Tu nuevo plan se activa cuando se complete el pago.</p>}
                    <small>Cotización válida hasta {dateTime.format(new Date(quoteData.expires_at))}</small>
                  </>
                ) : <p>Consulta cuánto pagarías hoy por subir de plan durante el resto de tu periodo actual.</p>}
              </div>
            )}
            {error && <p className="stripe-plan-dialog__error" role="alert">{message}</p>}
          </div>
          <footer className="stripe-plan-dialog__footer">
            <button className="subscription-card__retry" type="button" onClick={() => setOpen(false)} disabled={changing}>Volver</button>
            <button className="subscription-card__pay" type="button" onClick={submitChange} disabled={!canSubmit}>
              {quote.isPending ? "Calculando…" : confirm.isPending ? "Confirmando pago…" : schedule.isPending ? "Programando…"
                : target?.direction === "down" ? "Programar bajada" : quoteData
                  ? (hasCharge ? "Pagar y subir de plan" : "Confirmar aumento") : "Calcular cobro"}
            </button>
          </footer>
        </dialog>
      )}
    </>
  );
}
