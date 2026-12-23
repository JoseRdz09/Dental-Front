import { useEffect, useRef, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/hooks/useAuth";
import { ownerSubscriptionPath } from "../../auth/panelAccess";
import "../css/PlanUpgradeDialog.css";
import "../css/ModalsBlocked.css";

interface Props {
  checking: boolean;
  checkFailed: boolean;
  onCheck: () => void;
}

export default function ModalsBlocked({ checking, checkFailed, onCheck }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { role, activeOrganization, activeClinic, organizations, clinics, setActiveOrganization, setActiveClinic, signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const isOwner = role === "owner";
  const contexts = isOwner ? organizations.filter(({ role }) => role === "owner") : clinics.filter((clinic) => clinic.role === role);
  const currentContext = isOwner ? activeOrganization : activeClinic;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="plan-upgrade-dialog subscription-blocked-dialog"
      aria-labelledby="subscription-blocked-title"
      aria-describedby="subscription-blocked-description"
      onCancel={(event) => event.preventDefault()}
    >
      <div className="plan-upgrade-dialog__icon">
        <LockKeyhole size={26} aria-hidden="true" />
      </div>
      <h2 id="subscription-blocked-title">Suscripción sin vigencia</h2>
      <p id="subscription-blocked-description">
        El acceso a los módulos de {currentContext?.name ?? "tu organización"} está suspendido.
        {isOwner
          ? " Abre Configuración para consultar y pagar tu suscripción."
          : " Pide al propietario de la organización que gestione la renovación."}
      </p>

      {contexts.length > 1 && (
        <label className="subscription-blocked-dialog__context">
          {isOwner ? "Organización activa" : "Clínica activa"}
          <select
            value={currentContext?.id}
            onChange={(event) => (isOwner ? setActiveOrganization : setActiveClinic)(Number(event.target.value))}
          >
            {contexts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      )}

      {checkFailed && <p role="alert">No se pudo verificar la vigencia. Inténtalo de nuevo.</p>}
      <div className="plan-upgrade-dialog__actions">
        <button
          type="button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            void signOut().catch(() => undefined);
          }}
        >
          {leaving ? "Cerrando sesión…" : "Cerrar sesión"}
        </button>
        <button type="button" className="subscription-blocked-dialog__verify" onClick={onCheck} disabled={checking} autoFocus>
          {checking ? "Verificando…" : "Verificar vigencia"}
        </button>
        {isOwner && <Link to={ownerSubscriptionPath}>Ir a Configuración</Link>}
      </div>
    </dialog>
  );
}
