import { useEffect, useRef } from "react";

import AppointmentPaymentFields from "../../payment/components/AppointmentPaymentFields";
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

interface Props {
  mode: "create" | "edit";
  initialValues: AppointmentFormValues;
  options: ApiAppointmentOptions;
  clinicId: number;
  initialPatientName?: string;
  /** Suma de pagos `completed` de esta cita (0 al crear). */
  alreadyPaid?: number;
  onCollectDebt?: (patient: { id: number; name: string }) => void;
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

  const title = readOnly
    ? "Detalle de la cita"
    : isEdit
      ? "Editar cita"
      : "Nueva cita";

  return (
    <dialog
      ref={dialogRef}
      className="appt-modal"
      aria-labelledby="appt-modal-title"
      onClose={onClose}
      onCancel={(e) => saving && e.preventDefault()}
      onClick={(e) => {
        if (e.target === dialogRef.current && !saving) onClose();
      }}
    >
      <form className="appt-modal__form" onSubmit={form.submit} noValidate>
        <header className="appt-modal__header">
          <div>
            <h2 id="appt-modal-title">{title}</h2>
            <p>
              {readOnly
                ? "Consulta la información de la cita."
                : "Completa la información de la cita del paciente."}
            </p>
          </div>
          <button
            type="button"
            className="appt-modal__close"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar modal"
          >
            ×
          </button>
        </header>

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
              onCollectDebt={onCollectDebt}
            />

            <ScheduleSection
              values={values}
              limits={form.schedule}
              locked={locked}
              onChange={form.patch}
              onDateChange={form.changeDate}
              onStartTimeChange={form.changeStartTime}
            />

            <section className="appt-section appt-details">
              <SectionHeading
                number="03"
                title="Detalles adicionales"
                description="Observaciones opcionales sobre la cita."
              />
              <label className="appt-field">
                <span>Observaciones</span>
                <textarea
                  rows={3}
                  value={values.details}
                  onChange={(e) => form.patch({ details: e.target.value })}
                  placeholder="Escribe observaciones sobre la cita..."
                  disabled={locked}
                />
              </label>
            </section>
          </div>

          <div className="appt-column">
            <ItemsSection
              rows={form.rows}
              total={form.total}
              treatments={options.treatments}
              readOnly={readOnly}
              locked={locked}
              onAdd={form.addItem}
              onRemove={form.removeItem}
              onError={form.setError}
            />

            {values.status === PAYABLE_STATUS && (
              <section className="appt-section appt-payment-area">
                <SectionHeading
                  number="05"
                  title="Registro de pago"
                  description={
                    readOnly
                      ? "Resumen del pago de la cita."
                      : "Registra el importe recibido."
                  }
                />
                <AppointmentPaymentFields
                  total={form.total}
                  alreadyPaid={alreadyPaid}
                  value={values.payment}
                  onChange={form.patchPayment}
                  formatCurrency={formatCurrency}
                  disabled={locked}
                />
              </section>
            )}
          </div>
        </div>

        {error && !readOnly && (
          <div
            className="appt-modal__error"
            role="alert"
            aria-live="assertive"
          >
            <strong>No se pudo guardar la cita</strong>
            <p>{error}</p>
          </div>
        )}

        <footer className="appt-modal__actions">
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
              disabled={saving || form.schedule.noMoreSlotsToday}
            >
              {saving
                ? "Guardando..."
                : isEdit
                  ? "Guardar cambios"
                  : "Guardar cita"}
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