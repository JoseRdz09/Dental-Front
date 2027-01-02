import { useCallback, useEffect, useState } from "react";
import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueryFilters } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ArrowUpRight, ChevronRight, CreditCard, RefreshCw } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import { subscribePrivateChannel } from "../../../../lib/realtime/privateChannels";
import { getReverb } from "../../../../lib/realtime/reverb";
import { useAuth } from "../../auth/hooks/useAuth";
import { planAccessKey } from "../../plan-access/queries/planAccessQuery";
import { checkoutReturnVerification, refreshInactiveCheckoutAccess } from "../queries/checkoutReturnVerification";
import { stripePlanChangesKey } from "../queries/stripePlanChangesQuery";
import { subscriptionSettingsKeys, subscriptionSettingsQuery } from "../queries/subscriptionSettingsQuery";
import {
  discardSubscriptionCheckout,
  getSubscriptionBilling,
  openSubscriptionPortal,
  startSubscriptionCheckout,
  verifyStripeSubscription,
} from "../services/subscriptionBillingService";
import type { StripeOffer, SubscriptionVerificationStatus } from "../types/subscriptionBilling";
import StripePlanChange from "./StripePlanChange";
import SubscriptionPaymentFeedback from "./SubscriptionPaymentFeedback";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", currencyDisplay: "code" });
const verificationMessages = {
  synchronized: "Suscripción sincronizada correctamente.",
  up_to_date: "Tu suscripción ya está actualizada.",
  pending: "El pago todavía está pendiente.",
  error: "No se pudo verificar la suscripción. Intenta nuevamente.",
} as const;

type BillingAction =
  | { kind: "checkout"; offer: Pick<StripeOffer, "plan_id" | "interval"> }
  | { kind: "discard" | "portal" };

interface Props {
  organizationId: number;
  isVisible: boolean;
  legacyCheckoutUrl: string | null;
}

export default function StripeSubscriptionActions({ organizationId, isVisible, legacyCheckoutUrl }: Props) {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const { key: navigationKey } = useLocation();
  const outcome = params.get("billing_org") === String(organizationId) ? params.get("stripe") : null;
  const returnedFromCheckout = outcome === "success";
  const [selected, setSelected] = useState("");
  const [billingChangedAt, setBillingChangedAt] = useState(0);
  const [hasVisitedBilling, setHasVisitedBilling] = useState(isVisible);
  const watchBilling = isVisible || hasVisitedBilling;
  const queryClient = useQueryClient();
  const queryKey = subscriptionSettingsKeys.billing(organizationId);
  const billingQuery = useQuery(subscriptionSettingsQuery(
    queryKey, isVisible, returnedFromCheckout, (signal) => getSubscriptionBilling(organizationId, signal),
  ));
  const billing = billingQuery.data;
  const status = billing?.enabled ? billing.status : undefined;

  const refreshSettings = useCallback(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.billing(organizationId), exact: true }),
    queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.organization(organizationId), exact: true }),
    queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.movements(organizationId) }),
    queryClient.invalidateQueries({ queryKey: stripePlanChangesKey(organizationId), exact: true, refetchType: "none" }),
  ]), [organizationId, queryClient]);

  const accessFilters: QueryFilters = {
    queryKey: planAccessKey,
    predicate: ({ queryKey }) => queryKey[3] === organizationId,
  };

  useEffect(() => {
    if (isVisible) setHasVisitedBilling(true);
  }, [isVisible]);

  useEffect(() => {
    if (!watchBilling) return;
    let disposed = false;
    let subscribed = false;
    let leave: (() => void) | undefined;
    let leavePayments: (() => void) | undefined;
    const refresh = () => void refreshSettings();
    void getReverb()?.then((echo) => {
      if (disposed) return;
      leave = subscribePrivateChannel(echo, `organizations.${organizationId}.plan-access`, {
        event: ".plan-access.changed",
        onEvent: () => {
          setBillingChangedAt(Date.now());
          refresh();
        },
        onSubscribed: () => {
          if (subscribed) refresh();
          subscribed = true;
        },
        onUnavailable: () => undefined,
      });
      leavePayments = subscribePrivateChannel(echo, `organizations.${organizationId}.plan-access`, {
        event: ".subscription-payment.changed",
        onEvent: () => {
          setBillingChangedAt(Date.now());
          void queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.billing(organizationId), exact: true });
          void queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.movements(organizationId) });
        },
        onSubscribed: () => undefined,
        onUnavailable: () => undefined,
      });
    }).catch(() => undefined);
    return () => {
      disposed = true;
      leave?.();
      leavePayments?.();
    };
  }, [watchBilling, organizationId, refreshSettings, queryClient]);

  async function verify() {
    try {
      return await verifyStripeSubscription(organizationId);
    } finally {
      await Promise.all([refreshSettings(), queryClient.invalidateQueries(accessFilters)]);
    }
  }

  const returnVerification = useQuery(checkoutReturnVerification(
    organizationId, navigationKey, billing, verify, () => refreshInactiveCheckoutAccess(queryClient, accessFilters),
    isVisible && returnedFromCheckout && billingQuery.isSuccess && !billingQuery.isStale && !billingQuery.isFetching,
  ));
  const verificationKey = ["settings", "stripe-verify", organizationId] as const;
  const verification = useMutation({ mutationKey: verificationKey, mutationFn: verify, retry: false });
  const lastManualVerification = useMutationState({
    filters: { mutationKey: verificationKey, exact: true },
    select: ({ state }) => ({
      status: state.status,
      result: state.data as SubscriptionVerificationStatus | undefined,
      submittedAt: state.submittedAt,
    }),
  }).at(-1);
  const isVerifying = lastManualVerification?.status === "pending" || returnVerification.isFetching;
  const manualIsLatest = (lastManualVerification?.submittedAt ?? 0) >= returnVerification.dataUpdatedAt;
  const manualResult = lastManualVerification?.status === "error" ? "error" : lastManualVerification?.result;
  const result = manualIsLatest ? manualResult ?? returnVerification.data : returnVerification.data;
  const lastVerification = Math.max(lastManualVerification?.submittedAt ?? 0, returnVerification.dataUpdatedAt);
  const verificationResult = result === "pending" && billingChangedAt > lastVerification ? null : result;

  const mutation = useMutation({
    mutationFn: async (action: BillingAction) => {
      if (action.kind === "checkout") {
        return startSubscriptionCheckout(organizationId, action.offer.plan_id, action.offer.interval);
      }
      if (action.kind === "portal") return openSubscriptionPortal(organizationId);
      await discardSubscriptionCheckout(organizationId);
    },
    onSuccess: (result) => {
      if (result) window.location.assign(result.url);
      else void queryClient.invalidateQueries({ queryKey });
    },
    onError: () => void queryClient.invalidateQueries({ queryKey }),
  });
  const busy = mutation.isPending || billingQuery.isFetching || isVerifying;
  const message = isAxiosError<{ message?: string }>(mutation.error) &&
    [409, 422, 502, 503].includes(mutation.error.response?.status ?? 0)
    ? mutation.error.response?.data.message
    : null;

  if (billingQuery.isPending && !billing) {
    return <div className="subscription-card__footer"><p role="status">Consultando opciones de pago…</p></div>;
  }

  if (billingQuery.isError && !billing) {
    return (
      <div className="subscription-card__footer">
        <p role="alert">No pudimos consultar las opciones de pago.</p>
        <button type="button" className="subscription-card__retry" onClick={() => void billingQuery.refetch()} disabled={busy}>Reintentar</button>
      </div>
    );
  }

  if (!billing) return null;
  if (!billing.enabled) {
    return (
      <div className="subscription-card__footer">
        {legacyCheckoutUrl ? (
          <a className="subscription-card__pay" href={legacyCheckoutUrl} target="_blank" rel="noopener noreferrer">Pagar suscripción</a>
        ) : <p>El pago en línea todavía no está disponible.</p>}
      </div>
    );
  }

  const offerKey = ({ plan_id, interval }: StripeOffer) => `${plan_id}:${interval}`;
  const offer = billing.offers.find((item) => offerKey(item) === selected) ?? billing.offers[0];
  const awaitingPayment = status === "confirming" ||
    (status === "checkout" && returnVerification.isFetching);
  const paymentNotice = billing.pending_upgrade && billing.payment_notice?.change_id !== billing.pending_upgrade.id
    ? null : billing.payment_notice;

  return (
    <>
      <div className="subscription-card__footer">
        {billing.private_offer && (
          <div className="subscription-card__private">
            <strong>Oferta privada · {billing.private_offer.name}</strong>
            <p>Disponible hasta el {billing.private_offer.offer_expires_on}.</p>
            {billing.private_offer.monthly_price && <p>{mxn.format(Number(billing.private_offer.monthly_price))} al mes</p>}
            {billing.private_offer.annual_price && <p>{mxn.format(Number(billing.private_offer.annual_price))} al año</p>}
          </div>
        )}
        {status === "covered" && <p>Podrás contratar un plan en línea cuando termine la vigencia registrada.</p>}
        {outcome === "cancel" && billing.status !== "managed" && !paymentNotice && (
          <p role="status">La contratación quedó sin completar.</p>
        )}
        {awaitingPayment && !verificationResult && !paymentNotice && <p role="status">Estamos esperando la confirmación del pago.</p>}
        {billing.renewal_payment_url && (
          <a className="subscription-card__pay" href={billing.renewal_payment_url} target="_blank" rel="noopener noreferrer">
            Pagar renovación <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        )}
        {billing.pending && !awaitingPayment && (
          <>
            <p>Tienes un pago pendiente de completar.</p>
            <button type="button" className="subscription-card__pay" disabled={busy} onClick={() => {
              if (billing.pending) mutation.mutate({ kind: "checkout", offer: billing.pending });
            }}>Continuar pago</button>
            {billing.pending.can_discard && (
              <button type="button" className="subscription-card__retry" disabled={busy} onClick={() => mutation.mutate({ kind: "discard" })}>
                Descartar intento de pago
              </button>
            )}
          </>
        )}
        {status === "available" && (offer ? (
          <form className="subscription-card__billing-form" onSubmit={(event) => {
            event.preventDefault();
            if (!busy) mutation.mutate({ kind: "checkout", offer });
          }}>
            <label>
              <span>Plan y periodo de cobro</span>
              <select value={offerKey(offer)} onChange={(event) => setSelected(event.target.value)} disabled={mutation.isPending}>
                {billing.offers.map((item) => (
                  <option key={offerKey(item)} value={offerKey(item)}>
                    {item.offer_expires_on ? "Oferta privada · " : ""}{item.name} · {item.interval === "month" ? "Mensual" : "Anual"}
                  </option>
                ))}
              </select>
            </label>
            <div className="subscription-card__price" aria-live="polite">
              <strong>{mxn.format(Number(offer.amount))}</strong> / {offer.interval === "month" ? "mes" : "año"}
            </div>
            {offer.offer_expires_on && (
              <div className="subscription-card__private">
                <strong>Oferta exclusiva para tu organización</strong>
                <p>Contrata hasta el {offer.offer_expires_on}. El precio se mantiene en las renovaciones.</p>
                <p>Clínicas · {offer.limits?.clinics ?? "Sin límite"}</p>
                <p>Pacientes por clínica · {offer.limits?.patients ?? "Sin límite"}</p>
                <p>Integrantes por clínica · {offer.limits?.team_members ?? "Sin límite"}</p>
                <p>{offer.modules?.join(" · ") || "Sin módulos adicionales"}</p>
              </div>
            )}
            {offer.description && <p>{offer.description}</p>}
            <p>La suscripción se renovará automáticamente cada {offer.interval === "month" ? "mes" : "año"}.</p>
            <button className="subscription-card__pay" type="submit" disabled={busy}>
              {mutation.isPending && mutation.variables?.kind === "checkout" ? "Abriendo el pago…" : offer.offer_expires_on ? "Contratar y pagar" : "Contratar plan"}
            </button>
          </form>
        ) : <p>Por ahora no hay planes disponibles para contratar en línea.</p>)}
        {billing.status === "managed" && (
          <StripePlanChange
            organizationId={organizationId}
            canChange={billing.can_change_plan === true}
            pendingUpgrade={billing.pending_upgrade ?? null}
            pendingDowngrade={billing.pending_downgrade ?? null}
            busy={busy}
          />
        )}
        {billing.can_manage && (
          <button type="button" className="billing-action" disabled={busy} onClick={() => mutation.mutate({ kind: "portal" })}>
            <span className="billing-action__icon"><CreditCard size={20} aria-hidden="true" /></span>
            <span><strong>{mutation.isPending && mutation.variables?.kind === "portal" ? "Abriendo portal…" : "Gestionar pagos"}</strong>
              <small>Tarjetas, facturas y renovación</small></span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </button>
        )}
        {billing.can_verify && (
          <button type="button" className="billing-action" disabled={busy} onClick={() => {
            if (!busy && queryClient.isMutating({ mutationKey: verificationKey }) === 0) verification.mutate();
          }}>
            <span className="billing-action__icon"><RefreshCw size={18} aria-hidden="true" /></span>
            <span><strong>{isVerifying ? "Verificando suscripción…" : "Verificar suscripción"}</strong>
              <small>Actualiza el estado de tu pago</small></span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
        {mutation.isError && <p role="alert">{message ?? "No pudimos completar la solicitud de pago. Inténtalo de nuevo."}</p>}
      </div>
      {paymentNotice && user && (
        <SubscriptionPaymentFeedback organizationId={organizationId} userId={user.id} notice={paymentNotice} visible={isVisible} />
      )}
      {verificationResult && !isVerifying && (!paymentNotice || (manualIsLatest && manualResult) || verificationResult === "error") && (
        <p className="subscription-card__verification" role={verificationResult === "error" ? "alert" : "status"}>
          {verificationMessages[verificationResult]}
        </p>
      )}
    </>
  );
}
