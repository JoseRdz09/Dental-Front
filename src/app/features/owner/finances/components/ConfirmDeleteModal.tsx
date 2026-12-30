import { useEffect, useId, useRef, useState } from "react";
import toast from "react-hot-toast";
import AppToaster from "../../../../../assets/shared/components/AppToaster";
import type { ExpenseItem } from "../types/financeTypes";
import { errorMessage, money } from "../utils/financeUtils";
import "../css/ConfirmDeleteModal.css";

type Props = {
  expense: ExpenseItem;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
};

export default function ConfirmDeleteModal({ expense, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const toasterId = useId();
  const [deleting, setDeleting] = useState(false);

  // showModal() bloquea el fondo y mantiene el foco dentro del modal
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      toast.removeAll(toasterId);
    };
  }, [toasterId]);

  const handleConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onConfirm();
      toast.success("Gasto eliminado.");
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo eliminar el gasto. Inténtalo de nuevo."), { toasterId });
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className="fin-modal"
      aria-labelledby="fin-modal-title"
      onCancel={(e) => {
        e.preventDefault(); // tecla Escape
        if (!deleting) onCancel();
      }}
      onClick={(e) => {
        // clic en el fondo oscuro
        if (e.target === e.currentTarget && !deleting) onCancel();
      }}
    >
      <div className="fin-modal__body">
        <div className="fin-modal__icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
          </svg>
        </div>

        <h3 id="fin-modal-title" className="fin-modal__title">¿Eliminar este gasto?</h3>
        <p className="fin-modal__text">Esta acción no se puede deshacer.</p>

        <div className="fin-modal__detail">
          <span>{expense.description}</span>
          <strong>{money(expense.amount)}</strong>
        </div>

        <div className="fin-modal__actions">
          <button type="button" className="fin-modal__btn" onClick={onCancel} disabled={deleting} autoFocus>
            Cancelar
          </button>
          <button type="button" className="fin-modal__btn fin-modal__btn--danger" onClick={handleConfirm} disabled={deleting}>
            {deleting ? "Eliminando…" : "Eliminar gasto"}
          </button>
        </div>
      </div>
      <AppToaster toasterId={toasterId} />
    </dialog>
  );
}
