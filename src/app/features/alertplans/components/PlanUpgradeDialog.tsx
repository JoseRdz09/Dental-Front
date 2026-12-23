import { useEffect, useRef } from "react";
import { Check, LockKeyhole, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { ownerSubscriptionPath } from "../../auth/panelAccess";
import type { PlanUpgrade } from "../../plan-access/types/planAccess";
import "../css/PlanUpgradeDialog.css";

const monthlyPriceFormat = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
});

interface Props {
  title: string;
  description: string;
  icon?: LucideIcon;
  benefits?: readonly string[];
  upgrade?: PlanUpgrade;
  onClose: () => void;
}

export default function PlanUpgradeDialog({ title, description, icon: Icon = LockKeyhole, benefits, upgrade, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="plan-upgrade-dialog"
      aria-labelledby="plan-upgrade-title"
      aria-describedby="plan-upgrade-description"
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
    >
      <div className="plan-upgrade-dialog__icon">
        <Icon size={26} aria-hidden="true" />
      </div>
      <h2 id="plan-upgrade-title">{title}</h2>
      <p id="plan-upgrade-description">{description}</p>

      {benefits && (
        <ul className="plan-upgrade-dialog__benefits">
          {benefits.map((benefit) => (
            <li key={benefit}><Check size={18} aria-hidden="true" />{benefit}</li>
          ))}
        </ul>
      )}
      {upgrade && (
        <div className="plan-upgrade-dialog__offer">
          <p>Disponible en el plan <strong>{upgrade.plan_name}</strong>.</p>
          <p>Desbloquea este módulo por <strong>{monthlyPriceFormat.format(upgrade.additional_monthly_cents / 100)} MXN adicionales al mes</strong> respecto al precio mensual de tu plan actual.</p>
        </div>
      )}

      <div className="plan-upgrade-dialog__actions">
        <form method="dialog">
          <button type="submit" autoFocus>Ahora no</button>
        </form>
        <Link to={ownerSubscriptionPath} onClick={onClose}>Mejorar mi plan</Link>
      </div>
    </dialog>
  );
}
