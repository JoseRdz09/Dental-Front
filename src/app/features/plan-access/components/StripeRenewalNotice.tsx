import { Link } from "react-router-dom";
import { ownerSubscriptionPath } from "../../auth/panelAccess";
import type { BillingRenewal } from "../types/planAccess";
import "../css/StripeRenewalNotice.css";

const deadlineFormat = new Intl.DateTimeFormat("es-MX", {
  year: "numeric", month: "long", day: "numeric",
  hour: "numeric", minute: "2-digit", timeZoneName: "short",
});

export default function StripeRenewalNotice({ renewal, showLink }: { renewal: BillingRenewal; showLink?: boolean }) {
  return (
    <aside className="stripe-renewal-notice" role="status">
      <strong>{renewal.status === "expired" ? "Venció el plazo de pago" : "Renovación pendiente de pago"}</strong>
      <p>
        {renewal.status === "expired"
          ? "El acceso a los módulos está suspendido. Completa el pago para recuperarlo."
          : <>Paga antes del <time dateTime={renewal.grace_ends_at}>{deadlineFormat.format(new Date(renewal.grace_ends_at))}</time> para evitar la suspensión del acceso.</>}
      </p>
      {showLink && <Link to={ownerSubscriptionPath}>Ir a Suscripción y pagos</Link>}
    </aside>
  );
}
