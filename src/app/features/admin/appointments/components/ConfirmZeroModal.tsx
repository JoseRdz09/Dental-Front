import { useEffect, useRef } from "react";

import "../css/ConfirmZeroModal.css";

interface Props {
  total?: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmZeroModal({
  total = 0,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="appt-confirm"
      aria-labelledby="appt-confirm-title"
      // stopPropagation: que Escape no cierre también el modal de la cita.
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }}
      onClose={(e) => {
        e.stopPropagation();
        onCancel();
      }}
    >
      <h3 id="appt-confirm-title">¿Completar la cita en $0.00?</h3>
      <p>
        {total > 0
          ? `No se registrará ningún cobro y quedará un adeudo de $${total.toFixed(2)}. `
          : "La cita no tiene costo. "}
        Después no podrás modificar la cita.
      </p>

      <div className="appt-confirm__actions">
        <button
          type="button"
          className="appt-btn appt-btn--cancel"
          onClick={onCancel}
          autoFocus
        >
          Revisar
        </button>
        <button
          type="button"
          className="appt-btn appt-btn--primary"
          onClick={onConfirm}
        >
          Sí, completar en $0
        </button>
      </div>
    </dialog>
  );
}