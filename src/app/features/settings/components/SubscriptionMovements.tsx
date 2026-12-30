import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, ChevronDown, CircleAlert, CircleCheck, CircleMinus, History } from "lucide-react";
import { subscriptionSettingsKeys, subscriptionSettingsQuery } from "../queries/subscriptionSettingsQuery";
import { getSubscriptionMovements } from "../services/subscriptionBillingService";
import type { SubscriptionMovement } from "../types/subscriptionBilling";
import "../css/SubscriptionMovements.css";

const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", currencyDisplay: "code" });
const dateTime = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });
const operations = {
  subscription: "Contratación", renewal: "Renovación", upgrade: "Mejora de plan",
  downgrade: "Bajada de plan", period: "Vigencia",
};

function title({ kind, status }: SubscriptionMovement) {
  switch (status) {
    case "paid": return kind === "downgrade" ? "Renovación pagada con plan inferior" : `${operations[kind]} pagada`;
    case "failed": return `${operations[kind]} · Pago fallido`;
    case "pending": return `${operations[kind]} · Pago pendiente`;
    case "action_required": return `${operations[kind]} · El banco solicitó autorización`;
    case "scheduled": return "Bajada de plan programada";
    case "removed": return "Bajada de plan retirada";
    case "cancelled": return kind === "subscription" ? "Suscripción cancelada" : `${operations[kind]} cancelada`;
    case "changed": return "Cambio de plan";
    case "courtesy": return kind === "renewal" ? "Renovación de cortesía" : "Vigencia de cortesía";
    case "external_payment": return kind === "renewal" ? "Renovación con pago externo" : "Pago externo confirmado";
    case "assigned": return "Plan asignado";
  }
}

function Movement({ item }: { item: SubscriptionMovement }) {
  const warning = ["failed", "action_required", "pending"].includes(item.status);
  const closed = ["cancelled", "removed"].includes(item.status);
  const Icon = warning ? CircleAlert : closed ? CircleMinus : item.status === "scheduled" ? CalendarClock : CircleCheck;
  const plan = [item.previous_plan_name, item.plan_name].filter(Boolean).join(" → ");

  return (
    <li className="subscription-history__item">
      <span className={`subscription-history__icon ${warning ? "is-warning" : closed ? "is-closed" : ""}`}>
        <Icon aria-hidden="true" size={18} />
      </span>
      <div>
        <strong>{title(item)}</strong>
        {plan && <span>{plan}</span>}
        {item.effective_at && <span>Inicio previsto el {dateTime.format(new Date(item.effective_at))}</span>}
      </div>
      <time dateTime={item.occurred_at}>{dateTime.format(new Date(item.occurred_at))}</time>
      {item.amount_mxn_cents !== null
        ? <strong className="subscription-history__amount">{money.format(item.amount_mxn_cents / 100)}</strong>
        : item.status === "paid" && <span className="subscription-history__amount">Importe no registrado</span>}
    </li>
  );
}

export default function SubscriptionMovements({ organizationId, isVisible }: { organizationId: number; isVisible: boolean }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const panelId = useId();
  const history = useQuery(subscriptionSettingsQuery(
    subscriptionSettingsKeys.movements(organizationId, page), isVisible && open, false,
    (signal) => getSubscriptionMovements(organizationId, page, signal),
  ));

  return (
    <section className="subscription-history">
      <button
        className="subscription-history__toggle" type="button" aria-expanded={open} aria-controls={panelId}
        onClick={() => { setOpen(!open); setPage(1); }}
      >
        <span className="billing-action__icon"><History size={20} aria-hidden="true" /></span>
        <span><strong>Historial de movimientos</strong><small>Pagos, renovaciones y cambios de plan</small></span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={panelId} hidden={!open} aria-busy={history.isFetching}>
        {history.isPending && <p role="status">Consultando movimientos…</p>}
        {history.isError && (
          <p role="alert">
            No pudimos actualizar el historial.{" "}
            <button type="button" disabled={history.isFetching} onClick={() => void history.refetch()}>Reintentar</button>
          </p>
        )}
        {history.data && (history.data.data.length === 0
          ? <p>Todavía no hay movimientos registrados.</p>
          : <>
              <div className="subscription-history__labels" aria-hidden="true"><span>Movimiento</span><span>Fecha y hora</span><span>Importe</span></div>
              <ol>{history.data.data.map((item) => <Movement key={item.id} item={item} />)}</ol>
            </>
        )}
        {(page > 1 || history.data?.has_more) && (
          <nav aria-label="Páginas del historial">
            <button type="button" disabled={page === 1 || history.isFetching} onClick={() => setPage(page - 1)}>Anterior</button>
            <span aria-live="polite">Página {page}</span>
            <button type="button" disabled={!history.data?.has_more || history.isFetching} onClick={() => setPage(page + 1)}>Siguiente</button>
          </nav>
        )}
      </div>
    </section>
  );
}
