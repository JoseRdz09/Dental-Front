import { formatCurrency } from "../utils/appointmentForm";
import { initialCalendarRange } from "../utils/calendarRange";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import AppointmentCalendar from "../components/AppoinmentCalendar";
import AppointmentFormModal from "../components/AppoimentFormModal";
import PatientPaymentModal from "../../payment/components/PatientPaymentModal";
import ClinicCashierStatus from "../../cashier/components/ClinicCashierStatus";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

import type { Appointment } from "../types/appointment";
import type {
  AppointmentFormValues,
  AppointmentSubmitValues,
} from "../types/appointmentForm";

import { useAppointments } from "../hooks/useAppointments";
import { useAuth } from "../../../auth/hooks/useAuth";
import {
  appointmentToFormValues,
  slotToFormValues,
} from "../utils/Datetime";

/* ==========================================
   TIPOS
========================================== */

type ModalState =
  | { mode: "create"; values: AppointmentFormValues }
  | { mode: "edit"; appointmentId: string; initialPatientName?: string };

interface MonthRange {
  start: string;
  end: string;
}

/* ==========================================
   UTILIDADES
========================================== */

/** Próxima hora en punto, en formato local YYYY-MM-DDTHH:mm */
function getNextAvailableHour(): string {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);

  const pad = (n: number) => String(n).padStart(2, "0");

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

function ErrorMessage({
  message,
  onRetry,
  disabled,
}: {
  message: string;
  onRetry: () => void;
  disabled: boolean;
}) {
  return (
    <div role="alert">
      <p>{message}</p>
      <button type="button" onClick={onRetry} disabled={disabled}>
        Reintentar
      </button>
    </div>
  );
}

/* ==========================================
   COMPONENTE PRINCIPAL
========================================== */

export default function AppointmentsPage() {
  const { activeClinic } = useAuth();
  return <ClinicAppointmentsPage key={activeClinic?.id} />;
}

function ClinicAppointmentsPage() {
  const { user } = useAuth();
  const [monthRange, setMonthRange] = useState<MonthRange>(initialCalendarRange);
  const [calendarError, setCalendarError] = useState("");
  const [modal, setModal] = useState<ModalState | null>(null);

  const {
    accessDenied,
    appointments,
    liveStatus,
    appointmentDetail,
    appointmentDetailLoading,
    appointmentDetailFetching,
    options,
    optionsLoading,
    retryOptions,
    stats,
    clinicId,
    loading,
    statsLoading,
    error,
    reloadAppointments,
    refreshStats,
    saveAppointment,
    moveAppointment,
  } = useAppointments(
    monthRange.start,
    monthRange.end,
    modal?.mode === "edit" ? modal.appointmentId : null,
    modal !== null,
  );

  /* Detalle de la cita seleccionada (solo si coincide con el modal abierto). */
  const selectedDetail = useMemo(
    () =>
      modal?.mode === "edit" &&
      appointmentDetail &&
      String(appointmentDetail.id) === modal.appointmentId
        ? appointmentDetail
        : null,
    [modal, appointmentDetail],
  );

  /* Valores del formulario: se derivan, no se copian a estado. */
  const editValues = useMemo(
    () => (selectedDetail ? appointmentToFormValues(selectedDetail) : null),
    [selectedDetail],
  );

  const formValues = modal?.mode === "create" ? modal.values : editValues;

  /* Lo ya pagado de la cita (0 al crear). */
  const alreadyPaid = selectedDetail?.paidTotal ?? 0;

  /* Adeudos */
  const [collect, setCollect] = useState<{ id: number; name: string; appointmentId?: number; parentToasterId: string } | null>(null);
  const canOperate = stats.cashier_shift_active === true;

  useEffect(() => {
    if (!canOperate) {
      setModal(null);
      setCollect(null);
    }
  }, [canOperate]);

  /* ---------- Handlers ---------- */

  const handleMonthChange = (start: string, end: string) =>
    setMonthRange((current) =>
      current?.start === start && current?.end === end
        ? current
        : { start, end },
    );

  const openModal = (next: ModalState) => {
    if (!canOperate) return;
    setModal(next);
  };

  const closeModal = () => setModal(null);

  const handleEditAppointment = (appointment: Appointment) =>
    openModal({
      mode: "edit",
      appointmentId: String(appointment.id),
      initialPatientName: appointment.patientName,
    });

  /* El modal muestra sus propios errores, por eso aquí solo se
     relanza (no se duplica el toast). */
  const handleSubmit = async (values: AppointmentSubmitValues) => {
    if (!modal || !canOperate) return;

    const { appointment, updated } = await saveAppointment(values);
    setModal(null);

    if (values.payment) {
      const remaining = appointment.balance > 0
        ? `Saldo pendiente de ${formatCurrency(appointment.balance)}.`
        : "Saldo liquidado.";
      toast.success(`Pago registrado por ${formatCurrency(values.payment.amount)}. ${remaining}`);
    } else if (updated) {
      toast.success("Cambios de la cita guardados.");
    }
  };

  const handleMoveAppointment = async (
    appointmentId: string,
    range: MonthRange,
  ): Promise<boolean> => {
    if (!canOperate) return false;
    setCalendarError("");
    try {
      const success = await moveAppointment(appointmentId, range);

      if (!success) {
        setCalendarError("No se pudo mover la cita.");
        return false;
      }

      toast.success("Cita reprogramada correctamente.");
      return true;
    } catch (err) {
      console.error("Error al mover la cita:", err);
      setCalendarError("No se pudo mover la cita.");
      return false;
    }
  };

  const handleRetry = async () => {
    setCalendarError("");
    try {
      await reloadAppointments();
    } catch (err) {
      console.error("Error al cargar las citas:", err);
      setCalendarError("No se pudieron cargar las citas. Intenta nuevamente.");
    }
  };

  /* ---------- Estados previos al render ---------- */

  if (!clinicId && loading && !error) return <LoadingScreen />;

  if (accessDenied) {
    return (
      <ErrorMessage
        message="No se pudo confirmar el acceso a la agenda. Vuelve a verificar tus permisos."
        onRetry={() => void handleRetry()}
        disabled={loading}
      />
    );
  }

  if (!clinicId && error)
    return (
      <ErrorMessage
        message={error}
        onRetry={() => void handleRetry()}
        disabled={loading}
      />
    );

  /* ---------- Render ---------- */

  return (
    <>
      {loading && <LoadingScreen />}

      {liveStatus === "unavailable" && clinicId !== null && !error && (
        <p role="status" aria-live="polite">
          Conexión en vivo no disponible. La agenda se actualiza cada 30 segundos.
        </p>
      )}

      {statsLoading && (
        <p role="status" aria-live="polite">
          Actualizando estadísticas...
        </p>
      )}

      {(error || calendarError) && (
        <ErrorMessage
          message={error || calendarError}
          onRetry={() => void handleRetry()}
          disabled={loading}
        />
      )}

      {clinicId !== null && user && (
        <ClinicCashierStatus clinicId={clinicId} operatorId={user.id}
          shiftActive={stats.cashier_shift_active} shiftOverdue={stats.cashier_shift_overdue}
          canOpen={stats.cashier_can_open} dailyLimitReached={stats.cashier_daily_limit_reached} refreshStatus={refreshStats} />
      )}
      <AppointmentCalendar
        appointments={appointments}
        stats={stats}
        onMonthChange={handleMonthChange}
        onSelectAppointment={canOperate ? handleEditAppointment : undefined}
        onSlotClick={canOperate ? (dateStr, allDay) =>
          openModal({
            mode: "create",
            values: slotToFormValues(dateStr, allDay),
          }) : undefined
        }
        onMoveAppointment={canOperate ? (appointment, range) =>
          handleMoveAppointment(String(appointment.id), range) : undefined
        }
        onNewAppointment={canOperate ? () =>
          openModal({
            mode: "create",
            values: slotToFormValues(getNextAvailableHour(), false),
          }) : undefined
        }
      />

      {canOperate && modal && clinicId !== null && (
        formValues && options ? (
          <AppointmentFormModal
            key={modal.mode === "edit" ? modal.appointmentId : "new"}
            mode={modal.mode}
            initialValues={formValues}
            initialPatientName={
              modal.mode === "edit" ? modal.initialPatientName : undefined
            }
            alreadyPaid={alreadyPaid}
            clinicId={clinicId}
            options={options}
            onCollectDebt={setCollect}
            onSubmit={handleSubmit}
            onClose={closeModal}
          />
        ) : (
          <div
            className="appointment-detail-loading"
            role="status"
            aria-live="polite"
          >
            {appointmentDetailLoading || appointmentDetailFetching || optionsLoading ? (
              <LoadingScreen />
            ) : (
              <div>
                {!options ? (
                  <ErrorMessage
                    message="No se pudieron cargar los dentistas y tratamientos."
                    onRetry={() => void retryOptions()}
                    disabled={optionsLoading}
                  />
                ) : (
                  <p>No se pudo cargar el detalle de la cita.</p>
                )}
                <button type="button" onClick={closeModal}>
                  Cerrar
                </button>
              </div>
            )}
          </div>
        )
      )}

      {canOperate && collect && clinicId !== null && (
        <PatientPaymentModal
          key={collect.id}
          clinicId={clinicId}
          patientId={collect.id}
          appointmentId={collect.appointmentId}
          parentToasterId={collect.parentToasterId}
          patientName={collect.name}
          onCashierUnavailable={refreshStats}
          onClose={() => setCollect(null)}
        />
      )}
    </>
  );
}
