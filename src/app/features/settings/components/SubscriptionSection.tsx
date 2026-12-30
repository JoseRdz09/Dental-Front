import { useQuery } from "@tanstack/react-query";
import { CalendarCheck2, CalendarDays, Layers3 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../auth/hooks/useAuth";
import StripeRenewalNotice from "../../plan-access/components/StripeRenewalNotice";
import { usePlanAccess } from "../../plan-access/hooks/usePlanAccess";
import StripeSubscriptionActions from "./StripeSubscriptionActions";
import SubscriptionMovements from "./SubscriptionMovements";
import { subscriptionSettingsKeys, subscriptionSettingsQuery } from "../queries/subscriptionSettingsQuery";
import { getOrganization } from "../services/organizationService";
import type { OrganizationSubscription } from "../types/organization";
import "../css/OrganizationSection.css";

const statusLabels: Record<OrganizationSubscription["status"], string> = {
  draft: "Borrador",
  scheduled: "Programada",
  active: "Activa",
  expired: "Vencida",
  cancelled: "Cancelada",
};

const calendarDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "UTC" });
const localDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" });
const localTime = new Intl.DateTimeFormat("es-MX", { hour: "numeric", minute: "2-digit", timeZoneName: "short" });
const periodDates = [
  { key: "starts_on", exact: "starts_at", label: "Inicio de vigencia", Icon: CalendarDays },
  { key: "ends_on", exact: "ends_at", label: "Vencimiento", Icon: CalendarCheck2 },
] as const;

function PlanSummary({ subscription }: { subscription: OrganizationSubscription | null }) {
  const active = subscription?.status === "active" && !!subscription.plan;
  const draft = subscription?.status === "draft";
  const status = subscription?.status === "active" && !active ? "Acceso suspendido"
    : subscription ? statusLabels[subscription.status] : null;

  return (
    <div className="subscription-plan">
      <svg className="subscription-plan__art" viewBox="0 0 340 190" fill="none" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d={`M ${i * 6} -14 C ${130 + i * 4} 2, ${90 + i * 3} ${165 - i * 4}, 202 ${166 - i * 4} S 306 ${45 + i * 5}, 365 ${96 + i * 4}`} />
        ))}
      </svg>
      <div className="subscription-plan__top">
        <span><Layers3 size={17} aria-hidden="true" /> {active ? "Plan actual" : "Plan de servicio"}</span>
        {status && <span className={`subscription-plan__badge ${active ? "is-active" : ""}`}>{status}</span>}
      </div>

      <div className="subscription-plan__name">
        <h3>{draft ? "Por confirmar" : subscription?.plan?.name ?? "Sin plan asignado"}</h3>
        {draft && <p>Puedes contratar un plan en línea mientras la vigencia esté en borrador.</p>}
        {subscription?.manual_kind === "courtesy" && <p>Vigencia de cortesía</p>}
        {subscription?.manual_kind === "external_payment" && <p>Pago externo confirmado</p>}
      </div>

      {subscription && !draft && (
        <dl className="subscription-plan__dates">
          {periodDates.map(({ key, exact, label, Icon }) => {
            const instant = subscription[exact];
            const date = new Date(instant ?? subscription[key]);
            return (
              <div key={key}>
                <dt><Icon size={15} aria-hidden="true" /> {label}</dt>
                <dd>
                  <time dateTime={instant ?? subscription[key]}>
                    {instant ? localDate.format(date) : calendarDate.format(date)}
                    {instant && <small>{localTime.format(date)}</small>}
                  </time>
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
}

export default function SubscriptionSection({ organizationId, isVisible = true }: { organizationId: number; isVisible?: boolean }) {
  const [params] = useSearchParams();
  const returnedFromCheckout = params.get("stripe") === "success" && params.get("billing_org") === String(organizationId);
  const { planOrganizationId } = useAuth();
  const access = usePlanAccess();
  const renewal = planOrganizationId === organizationId ? access.data?.renewal : undefined;
  const subscriptionQuery = useQuery(subscriptionSettingsQuery(
    subscriptionSettingsKeys.organization(organizationId), isVisible, returnedFromCheckout,
    (signal) => getOrganization(organizationId, signal),
  ));
  const checkoutUrl = subscriptionQuery.isSuccess ? subscriptionQuery.data.checkout_url : null;

  async function retrySubscription() {
    const toastId = toast.loading("Consultando suscripción…");
    const result = await subscriptionQuery.refetch({ cancelRefetch: false });
    if (result.isError) {
      toast.error("No pudimos consultar la suscripción.", { id: toastId });
      return;
    }
    toast.success("Información de la suscripción actualizada.", { id: toastId });
  }

  return (
    <section id="suscripcion" className="subscription-card" aria-labelledby="subscription-heading">
      <h2 id="subscription-heading">Suscripción y pagos</h2>
      {renewal && <StripeRenewalNotice renewal={renewal} />}
      <div className="subscription-card__overview">
        {subscriptionQuery.isSuccess ? (
          <PlanSummary subscription={subscriptionQuery.data.subscription} />
        ) : (
          <div className="subscription-plan">
            {subscriptionQuery.isPending ? <p role="status">Cargando suscripción…</p> : (
              <>
                <p role="alert">No pudimos consultar la suscripción.</p>
                <button className="subscription-card__retry" type="button" disabled={subscriptionQuery.isFetching}
                  onClick={() => void retrySubscription()}>Reintentar</button>
              </>
            )}
          </div>
        )}
        <StripeSubscriptionActions key={organizationId} organizationId={organizationId} isVisible={isVisible} legacyCheckoutUrl={checkoutUrl} />
      </div>
      <SubscriptionMovements key={`history-${organizationId}`} organizationId={organizationId} isVisible={isVisible} />
    </section>
  );
}
