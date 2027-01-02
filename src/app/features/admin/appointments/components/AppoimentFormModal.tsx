import { useEffect, useRef } from "react";

import AppToaster from "../../../../../assets/shared/components/AppToaster";
import { CalendarDays, Wallet, X } from "lucide-react";
import { STATUS_OPTIONS, getStatusStyle } from "../constants/Appointmentstatus";
import AppointmentPaymentFields, { paymentCents } from "../../payment/components/AppointmentPaymentFields";
import type {
  AppointmentFormValues,
  AppointmentSubmitValues,
} from "../types/appointmentForm";
import type { ApiAppointmentOptions } from "../services/appointmentService";
import { useAppointmentForm } from "../hooks/useAppointmentForm";
import { PAYABLE_STATUS, formatCurrency } from "../utils/appointmentForm";

import SectionHeading from "../components/SectionHeading";
import PatientSection from "../components/PatientSection";
import ScheduleSection from "../components/ScheduleSection";
import ItemsSection from "../components/ItemsSection";
import ConfirmZeroModal from "../components/ConfirmZeroModal";

import "../css/Appointmentformmodal.css";
import "../css/VisitDialog.css";

interface Props {
  mode: "create" | "edit";
  initialValues: AppointmentFormValues;
  options: ApiAppointmentOptions;
  clinicId: number;
  initialPatientName?: string;
  /** Suma de pagos `completed` de esta cita (0 al crear). */
  alreadyPaid?: number;
  onCollectDebt?: (patient: { id: number; name: string; appointmentId?: number; parentToasterId: string }) => void;
  onSubmit: (values: AppointmentSubmitValues) => Promise<void> | void;
  onClose: () => void;
}

/* Para reiniciar el formulario al cambiar de cita, usa `key` desde el padre. */
export default function AppointmentFormModal({
  mode,
  initialValues,
  options,
  clinicId,
  initialPatientName = "",
  alreadyPaid = 0,
  onCollectDebt,
  onSubmit,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const form = useAppointmentForm({
    mode,
    initialValues,
    treatments: options.treatments,
    alreadyPaid,
    onSubmit,
  });
  const { values, error, saving, isEdit, readOnly, locked } = form;

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const excludeAppointmentId =
    isEdit && initialValues.id && Number.isFinite(Number(initialValues.id))
      ? Number(initialValues.id)
      : undefined;

  const payable = values.status === PAYABLE_STATUS;
  const canPrepare = values.status === "Pendiente" || values.status === "Confirmada";
  const pending = form.pendingCents;
  const received = payable && !readOnly ? paymentCents(values.payment.amount) : 0;
  const invalidAmount = received < 0 || received > pending || !Number.isFinite(received);
  const statusStyle = getStatusStyle(values.status);
  const billingColumn = useRef<HTMLDivElement>(null);
  const paymentArea = useRef<HTMLElement>(null);
  function submitLabel() {
    if (saving) return "Guardando…";
    if (!payable) return isEdit ? "Guardar cambios" : "Guardar cita";
    if (invalidAmount) return "Revisa el importe";
    if (received > 0) return `Completar y cobrar ${formatCurrency(received / 100)}`;
    return pending > 0 ? "Completar sin cobrar" : "Completar cita";
  }

  function preparePayment() {
    form.patch({ status: PAYABLE_STATUS });
    requestAnimationFrame(() => {
      paymentArea.current?.querySelector("input")?.focus({ preventScroll: true });
      paymentArea.current?.scrollIntoView({ block: "start" });
    });
  }

  const title = readOnly
    ? "Detalle de la cita"
    : isEdit
      ? "Editar cita"
      : "Nueva cita";

  return (
    <dialog
      ref={dialogRef}
      className="appt-modal visit-dialog"
      aria-labelledby="appt-modal-title"
      onClose={onClose}
      onCancel={(e) => saving && e.preventDefault()}
      onClick={(e) => {
        if (e.target === dialogRef.current && !saving) onClose();
      }}
    >
      <AppToaster toasterId={form.feedback.toasterId} />
      <form className="appt-modal__form" onSubmit={form.submit} noValidate>
        <header className="appt-modal__header">
          <div className="visit-title">
            <CalendarDays aria-hidden="true" size={24} />
            <div>
              <h2 id="appt-modal-title">{title}</h2>
              {initialPatientName && <p>{initialPatientName}</p>}
            </div>
          </div>
          <button type="button" className="visit-jump" onClick={() => {
            billingColumn.current?.focus({ preventScroll: true });
            billingColumn.current?.scrollIntoView({ block: "start" });
          }}>Tratamientos y pago ↓</button>
          <label className="visit-status">
            <span>Estado de la cita</span>
            <select value={values.status} disabled={locked}
              style={{ color: statusStyle.fg, backgroundColor: statusStyle.bg }}
              onChange={event => {
                const status = event.target.value as AppointmentFormValues["status"];
                form.patch({ status });
                if (status === PAYABLE_STATUS) {
                  requestAnimationFrame(() => paymentArea.current?.scrollIntoView({ block: "nearest" }));
                }
              }}>
              {STATUS_OPTIONS.map(status => <option key={status}>{status}</option>)}
            </select>
          </label>
          <button
            type="button"
            className="appt-modal__close"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="visit-body">
          {form.lockedMessage && (
            <p className="appt-inline-warning" role="status">
              {form.lockedMessage}
            </p>
          )}

          <div className="appt-modal__grid">
            <div className="appt-column">
              <PatientSection
                clinicId={clinicId}
                initialPatientName={initialPatientName}
                patientId={values.patientId}
                dentistUserId={values.dentistUserId}
                dentists={options.dentists}
                patientLocked={isEdit}
                saving={saving}
                locked={locked}
                excludeAppointmentId={excludeAppointmentId}
                onChange={form.patch}
                onCollectDebt={onCollectDebt && (patient => onCollectDebt({ ...patient, parentToasterId: form.feedback.toasterId }))}
              />

              <ScheduleSection
                values={values}
                limits={form.schedule}
                locked={locked}
                onChange={form.patch}
                onDateChange={form.changeDate}
                onStartTimeChange={form.changeStartTime}
              />

              <details className="appt-section appt-details" open={Boolean(initialValues.details)}>
                <summary>Observaciones {initialValues.details ? "" : "(opcional)"}</summary>
                <label className="appt-field">
                  <textarea
                    aria-label="Observaciones"
                    rows={3}
                    value={values.details}
                    onChange={(e) => form.patch({ details: e.target.value })}
                    placeholder="Escribe observaciones sobre la cita..."
                    disabled={locked}
                  />
                </label>
              </details>
            </div>

            <div className="appt-column" tabIndex={-1} ref={billingColumn}>
              <ItemsSection
                visit
                pageSize={4}
                rows={form.rows}
                total={form.total}
                treatments={options.treatments}
                readOnly={readOnly}
                locked={locked}
                onAdd={form.addItem}
                onRemove={form.removeItem}
                onError={form.setError}
              />

              <section className="appt-section visit-payment" ref={paymentArea}>
                <SectionHeading number="04" title="Pago de la cita" description="" />
                <dl className="visit-balance" aria-live="polite">
                  <div><dt>Total</dt><dd>{formatCurrency(form.total)}</dd></div>
                  <div><dt>Pagado</dt><dd>{formatCurrency(alreadyPaid)}</dd></div>
                  <div><dt>Pendiente</dt><dd>{formatCurrency(pending / 100)}</dd></div>
                </dl>

                {canPrepare && !readOnly && (
                  <>
                    <p>{form.rows.length
                      ? "Preparar el cobro cambia el estado a completada. Revisa el importe antes de guardar."
                      : "Agrega un tratamiento o cargo para preparar el cobro."}</p>
                    <button type="button" className="appt-btn appt-btn--secondary" disabled={locked || !form.rows.length}
                      onClick={preparePayment}>
                      <Wallet size={18} aria-hidden="true" /> Preparar cobro
                    </button>
                  </>
                )}
                {!payable && !canPrepare && <p>Este estado no permite registrar pagos.</p>}
                {payable && pending === 0 && !invalidAmount && (
                  <p className="receipt-feedback is-paid">{form.total === 0 ? "Cita sin costo." : "Esta cita está liquidada."}</p>
                )}
                {payable && !readOnly && (pending > 0 || invalidAmount) && (
                  <AppointmentPaymentFields
                    pendingCents={pending}
                    value={values.payment}
                    onChange={form.patchPayment}
                    showPreview={!error}
                    formatCurrency={formatCurrency}
                    disabled={locked}
                  />
                )}
                {payable && readOnly && pending > 0 && onCollectDebt && values.patientId !== null && excludeAppointmentId && (
                  <button type="button" className="appt-btn appt-btn--primary"
                    onClick={() => onCollectDebt({ id: Number(values.patientId), name: initialPatientName, appointmentId: excludeAppointmentId, parentToasterId: form.feedback.toasterId })}>
                    <Wallet size={18} aria-hidden="true" /> Cobrar saldo de esta cita
                  </button>
                )}
                {payable && !readOnly && <p>Al guardar, la cita quedará completada y ya no podrás editarla.</p>}
              </section>
            </div>
          </div>
        </div>

        {!payable && values.payment.amount && !readOnly && (
          <p className="appt-inline-warning" role="status">
            El importe capturado solo se registrará si guardas la cita como completada.
          </p>
        )}
        {error && !readOnly && (
          <div
            className="appt-modal__error"
            role="alert"
            aria-live="assertive"
          >
            <p>{error}</p>
          </div>
        )}

        <footer className="appt-modal__actions">
          <div className="visit-footer-total">
            <span>{payable && !readOnly ? "Saldo al guardar" : "Total de la cita"}</span>
            <strong>{invalidAmount ? "—" : formatCurrency(payable && !readOnly ? (pending - received) / 100 : form.total)}</strong>
          </div>
          <button
            type="button"
            className="appt-btn appt-btn--cancel"
            onClick={onClose}
            disabled={saving}
          >
            {readOnly ? "Cerrar" : "Cancelar"}
          </button>

          {!readOnly && (
            <button
              type="submit"
              className="appt-btn appt-btn--primary"
              disabled={saving || form.schedule.noMoreSlotsToday || invalidAmount}
            >
              {submitLabel()}
            </button>
          )}
        </footer>
      </form>

      {form.confirmZero && (
        <ConfirmZeroModal
          total={form.total}
          onConfirm={form.confirmZeroSave}
          onCancel={form.cancelZeroSave}
        />
      )}
    </dialog>
  );
}
