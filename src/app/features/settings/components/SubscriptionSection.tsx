import { useQuery } from "@tanstack/react-query";
import { getOrganization } from "../services/organizationService";
import type { OrganizationSubscription } from "../types/organization";
import "../css/OrganizationSection.css";

const subscriptionStatusLabels: Record<OrganizationSubscription["status"], string> = {
  scheduled: "Programada",
  active: "Activa",
  expired: "Vencida",
  cancelled: "Cancelada",
};

const subscriptionDateFormat = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "long",
  timeZone: "UTC",
});

const periodDates = [
  { key: "starts_on", label: "Inicio de la vigencia" },
  { key: "ends_on", label: "Vencimiento" },
] as const;

export default function SubscriptionSection({ organizationId, isVisible = true }: { organizationId: number; isVisible?: boolean }) {
  const subscriptionQuery = useQuery({
    queryKey: ["settings", "organization", organizationId],
    queryFn: ({ signal }) => getOrganization(organizationId, signal),
    enabled: isVisible,
  });
  const subscription = subscriptionQuery.data?.subscription;
  const checkoutUrl = subscriptionQuery.isSuccess ? subscriptionQuery.data.checkout_url : null;

  return (
    <article id="suscripcion" className="settings-card subscription-card">

      <div className="subscription-card__top">
        <div className="subscription-card__heading">
          <div className="subscription-card__icon">
            <svg viewBox="0 0 24 24" fill="none">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20M6 15h4" />
            </svg>
          </div>

          <div>
            <h2>Suscripción y pagos</h2>
            <p>
              Consulta y administra tu plan de servicio.
            </p>
          </div>
        </div>

        {subscription && (
          <span
            className={`subscription-card__badge ${
              subscription.status === "active" ? "is-active" : "is-pending"
            }`}
          >
            <span aria-hidden="true" />
            {subscriptionStatusLabels[subscription.status]}
          </span>
        )}
      </div>

      {subscriptionQuery.isPending && (
        <div className="subscription-card__plan" role="status">
          <p>Cargando suscripción…</p>
        </div>
      )}
      {subscriptionQuery.isError && (
        <div className="subscription-card__plan">
          <p role="alert">No pudimos consultar la suscripción.</p>
          <button
            className="subscription-card__retry"
            type="button"
            disabled={subscriptionQuery.isFetching}
            onClick={() => void subscriptionQuery.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {subscriptionQuery.isSuccess && !subscription && (
        <div className="subscription-card__plan">
          <h3>Sin suscripción registrada</h3>
        </div>
      )}
      {subscription && (
        <>
          <div className="subscription-card__plan">
            <span>{subscription.status === "active" ? "PLAN ACTUAL" : "PLAN DE LA VIGENCIA"}</span>
            <h3>{subscription.plan?.name ?? "Sin plan asignado"}</h3>
          </div>

          <div className="subscription-card__details">
            {periodDates.map(({ key, label }) => (
              <div className="subscription-card__detail" key={key}>
                <div className="subscription-card__detail-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                  </svg>
                </div>
                <div>
                  <span>{label}</span>
                  <strong>
                    <time dateTime={subscription[key]}>
                      {subscriptionDateFormat.format(new Date(subscription[key]))}
                    </time>
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="subscription-card__footer">
        <div>
          <strong>Gestiona tu suscripción</strong>
          <p>
            {checkoutUrl
              ? "Abre el enlace de pago para activar o renovar tu servicio."
              : "Consulta el estado y la vigencia de tu plan."}
          </p>
        </div>

        {checkoutUrl ? (
          <a className="subscription-card__pay" href={checkoutUrl} target="_blank" rel="noopener noreferrer">
            Pagar suscripción
            <span aria-hidden="true">→</span>
          </a>
        ) : (
          <button type="button" className="subscription-card__pay" disabled>Pagar suscripción</button>
        )}
      </div>

      {subscriptionQuery.isSuccess && !checkoutUrl && (
        <small className="subscription-card__notice">
          El pago en línea todavía no está disponible. Contacta al administrador de tu suscripción.
        </small>
      )}

    </article>

  );
}
