import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";

import type { PaymentMethod } from "../../appointments/types/appointmentForm";
import {
  usePatientAccount,
  usePatientPaymentActions,
} from "../hooks/usePatientAccount";
import AppointmentPaymentFields, { paymentCents, toCents } from "./AppointmentPaymentFields";
import { usePaymentLiveStatus } from "../hooks/PaymentUpdatesProvider";
import { isCashierShiftError } from "../../cashier/services/cashierApi";
import "../css/PaymentModal.css";

interface Props {
  clinicId: number;
  patientId: number;
  patientName?: string;
  appointmentId?: number;
  parentToasterId?: string;
  onClose: () => void;
  onCashierUnavailable: () => Promise<unknown>;
}

const ALL = "all";

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

const formatCurrency = (n: number) => money.format(n);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

/** Primer mensaje de error legible de una respuesta de Laravel. */
function getErrorMessage(err: unknown): string {
  const e = err as {
    response?: {
      status?: number;
      data?: { message?: string; errors?: Record<string, string[]> };
    };
    message?: string;
  };

  const errors = e.response?.data?.errors;
  const first = errors ? Object.values(errors).flat()[0] : undefined;

  if (first) return first;
  if (e.response?.status === 403) return "No tienes permisos para esta operación.";

  return (
    e.response?.data?.message ??
    e.message ??
    "No se pudo registrar el pago. Inténtalo nuevamente."
  );
}

export default function PatientPaymentModal({
  clinicId,
  patientId,
  patientName,
  appointmentId,
  parentToasterId,
  onClose,
  onCashierUnavailable,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const { data: account, isLoading, isError, isFetching } = usePatientAccount(
    clinicId,
    patientId,
  );
  const { pay } = usePatientPaymentActions(clinicId, patientId);
  const liveStatus = usePaymentLiveStatus();
  const submitting = useRef(false);

  const [target, setTarget] = useState<string>(appointmentId == null ? ALL : String(appointmentId));
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Una clave por apertura: un reintento no duplica el cobro.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const saving = pay.isPending;
  const debts = account?.debts ?? [];

  // Máximo que se puede cobrar según el destino elegido.
  const selected =
    target === ALL ? null : debts.find((d) => String(d.id) === target) ?? null;

  const maxCents = toCents(target === ALL ? (account?.totalDebt ?? 0) : (selected?.balance ?? 0));
  const typedCents = paymentCents(amount);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving || submitting.current || isFetching || isError) return;

    if (target !== ALL && !selected)
      return setError("La cita seleccionada ya no tiene saldo pendiente. Elige otra cita antes de cobrar.");

    if (!Number.isFinite(typedCents) || typedCents <= 0)
      return setError("Ingresa un monto válido.");

    if (typedCents > maxCents)
      return setError("El pago no puede ser mayor al adeudo.");

    try {
      submitting.current = true;
      setError(null);

      await pay.mutateAsync({
        amount: typedCents / 100,
        method,
        reference:
          method === "cash" ? null : reference.trim() || null,
        appointmentId: selected ? selected.id : null,
        idempotencyKey,
      });

      toast.success(`Pago registrado · ${formatCurrency(typedCents / 100)}`,
        parentToasterId ? { toasterId: parentToasterId } : undefined);
      onClose();
    } catch (err) {
      console.error("Error al registrar el pago:", err);
      setError(getErrorMessage(err));
      if (isCashierShiftError(err)) void onCashierUnavailable();
    } finally {
      submitting.current = false;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="appt-modal pay-modal"
      aria-labelledby="debt-modal-title"
      onClose={onClose}
      onCancel={(e) => saving && e.preventDefault()}
      onClick={(e) => {
        if (e.target === dialogRef.current && !saving) onClose();
      }}
    >
      <form className="appt-modal__form" onSubmit={handleSubmit} noValidate>
        <h2 id="debt-modal-title" className="appt-modal__title">
          {appointmentId ? "Cobrar esta cita" : "Cobrar adeudo"}{patientName ? ` — ${patientName}` : ""}
        </h2>

        {(isLoading || liveStatus === "connecting") && <p role="status">Cargando adeudo…</p>}
        {liveStatus === "unavailable" && !isError && (
          <p role="status">La cuenta se actualiza cada 30 segundos mientras vuelve la conexión en vivo.</p>
        )}
        {target !== ALL && !selected && account && (
          <p role="status">La cita seleccionada ya no tiene saldo pendiente.</p>
        )}

        {isError && (
          <p className="appt-modal__error" role="alert">
            No se pudo cargar el adeudo del paciente.
          </p>
        )}

        {account && target === ALL && debts.length === 0 && (
          <p role="status">Este paciente no tiene adeudos pendientes.</p>
        )}

        {account && debts.length > 0 && (!appointmentId || selected) && (
          <>
            {!appointmentId && <div className="appt-items__summary">
              <div>
                <span>Adeudo total</span>
                <small>
                  {debts.length} {debts.length === 1 ? "cita" : "citas"} con
                  saldo
                </small>
              </div>
              <strong>{formatCurrency(account.totalDebt)}</strong>
            </div>}

            <div className="appt-items__table">
              {(appointmentId && selected ? [selected] : debts).map((d) => (
                <div className="appt-items__item" key={d.id}>
                  <div className="appt-items__item-info">
                    <strong>{d.title}</strong>
                    <span>
                      {formatDate(d.startAt)} · Total {formatCurrency(d.total)}{" "}
                      · Pagado {formatCurrency(d.paidTotal)}
                    </span>
                  </div>
                  <strong className="appt-items__total">
                    {formatCurrency(d.balance)}
                  </strong>
                </div>
              ))}
            </div>

            {!appointmentId && <label className="appt-field">
              <span>Aplicar a</span>
              <select
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  setAmount("");
                  setError(null);
                }}
                disabled={saving}
              >
                <option value={ALL}>
                  Todo el adeudo (las más antiguas primero)
                </option>
                {debts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {formatDate(d.startAt)} — {d.title} (
                    {formatCurrency(d.balance)})
                  </option>
                ))}
              </select>
            </label>}

            {maxCents > 0 && (
              <>
                <strong>Saldo pendiente · {formatCurrency(maxCents / 100)}</strong>
                <AppointmentPaymentFields
                  pendingCents={maxCents}
                  showPreview={!error && !isError}
                  value={{ amount, method, reference }}
                  onChange={change => {
                    if (change.amount !== undefined) setAmount(change.amount);
                    if (change.method !== undefined) setMethod(change.method);
                    if (change.reference !== undefined) setReference(change.reference);
                    setError(null);
                  }}
                  formatCurrency={formatCurrency}
                  disabled={saving}
                />
              </>
            )}
          </>
        )}

        {error && (
          <div className="appt-modal__error" role="alert" aria-live="assertive">
            <div className="appt-modal__error-header">
              <span className="appt-modal__error-icon">!</span>
              <strong>No se pudo registrar el pago</strong>
            </div>
            <p>{error}</p>
          </div>
        )}

        <div className="appt-modal__actions">
          <button
            type="button"
            className="appt-btn"
            onClick={onClose}
            disabled={saving}
          >
            Cerrar
          </button>

          {debts.length > 0 && (
            <button
              type="submit"
              className="appt-btn appt-btn--primary"
              disabled={saving || isFetching || isError || !(typedCents > 0 && typedCents <= maxCents)}
            >
              {saving ? "Guardando…" : typedCents > 0 && typedCents <= maxCents ? `Registrar ${formatCurrency(typedCents / 100)}` : "Registrar pago"}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
