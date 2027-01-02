import { initialCalendarRange } from "../../../admin/appointments/utils/calendarRange";
import { useEffect, useRef, useState } from "react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { CalendarDays, Clock3, FileText, X } from "lucide-react";
import AppointmentCalendar from "../../../admin/appointments/components/AppoinmentCalendar";
import { getStatusStyle } from "../../../admin/appointments/constants/Appointmentstatus";
import { getDoctorAppointments } from "../../../admin/appointments/services/appointmentService";
import type { Appointment, AppointmentRange } from "../../../admin/appointments/types/appointment";
import { useAuth } from "../../../auth/hooks/useAuth";
import { useOutletContext } from "react-router-dom";
import { doctorAppointmentsKey, doctorReadPolicy, type AppointmentsLiveStatus } from "../hooks/doctorAppointmentStream";
import DoctorAppointmentItems from "../components/DoctorAppointmentItems";
import "../css/DoctorAppointmentsPage.css";

function isAccessError(error: unknown) {
  return isAxiosError(error) && [401, 403, 419].includes(error.response?.status ?? 0);
}

const dateFormat = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "full",
});
const timeFormat = new Intl.DateTimeFormat("es-MX", {
  timeStyle: "short",
  hour12: false,
});

function AppointmentTime({ label, value }: { label: string; value: string }) {
  const date = new Date(value);
  const valid = !Number.isNaN(date.getTime());

  return (
    <div className="doctor-appointment-details__time-card">
      <dt><Clock3 size={16} aria-hidden="true" />{label}</dt>
      <dd>
        {valid ? (
          <time dateTime={value}>
            <strong>{timeFormat.format(date)}</strong>
            <span>{dateFormat.format(date)}</span>
          </time>
        ) : "Horario sin registrar"}
      </dd>
    </div>
  );
}

function AppointmentDetails({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const status = getStatusStyle(appointment.status);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="doctor-appointment-details" aria-labelledby="doctor-appointment-title" onClose={onClose}>
      <header className="doctor-appointment-details__header">
        <div className="doctor-appointment-details__top">
          <div className="doctor-appointment-details__label">
            <span className="doctor-appointment-details__icon">
              <CalendarDays size={21} aria-hidden="true" />
            </span>
            <span>Detalle de la cita</span>
          </div>
          <form method="dialog">
            <button type="submit" className="doctor-appointment-details__close" aria-label="Cerrar detalle de la cita">
              <X size={21} aria-hidden="true" />
            </button>
          </form>
        </div>
        <div className="doctor-appointment-details__identity">
          <div>
            <h2 id="doctor-appointment-title">{appointment.patientName}</h2>
            <p>{appointment.treatment}</p>
          </div>
          <span className="doctor-appointment-details__status" style={{ backgroundColor: status.bg, color: status.fg }}>
            {status.label}
          </span>
        </div>
      </header>
      <div className="doctor-appointment-details__body">
        <div className="doctor-appointment-details__overview">
          <dl className="doctor-appointment-details__schedule">
            <AppointmentTime label="Inicio" value={appointment.start} />
            <AppointmentTime label="Fin" value={appointment.end} />
          </dl>
          {appointment.details.trim() && (
            <details className="doctor-appointment-details__notes">
              <summary><FileText size={17} aria-hidden="true" />Notas de la cita</summary>
              <p>{appointment.details}</p>
            </details>
          )}
        </div>
        <DoctorAppointmentItems appointmentId={appointment.id} />
      </div>
      <footer className="doctor-appointment-details__footer">
        <form method="dialog">
          <button type="submit" className="doctor-appointment-details__done">Cerrar</button>
        </form>
      </footer>
    </dialog>
  );
}

export default function DoctorAppointmentsPage() {
  const { activeClinic, user } = useAuth();
  const clinicId = activeClinic?.id;
  const liveStatus = useOutletContext<AppointmentsLiveStatus>();
  const [range, setRange] = useState<AppointmentRange>(initialCalendarRange);
  const [selectedId, setSelectedId] = useState<string>();
  const appointments = useQuery({
    queryKey: [...doctorAppointmentsKey(user?.id, clinicId), range],
    queryFn: user && clinicId
      ? ({ signal }) => getDoctorAppointments(clinicId, range.start, range.end, { signal })
      : skipToken,
    ...doctorReadPolicy(liveStatus, Boolean(user && clinicId)),
    refetchOnWindowFocus: (query) => !isAccessError(query.state.error),
    retry: (count, error) => count < 1 && !isAccessError(error),
  });

  const accessDenied = isAccessError(appointments.error);
  const visibleAppointments = accessDenied || liveStatus === "connecting" ? [] : appointments.data ?? [];
  const selected = visibleAppointments.find(({ id }) => id === selectedId);

  useEffect(() => {
    if (selectedId && !selected && (appointments.isSuccess || accessDenied)) {
      setSelectedId(undefined);
    }
  }, [accessDenied, appointments.isSuccess, selected, selectedId]);

  return (
    <>
      {(appointments.isLoading || liveStatus === "connecting") && (
        <p className="doctor-appointments__notice" role="status">Cargando tus citas…</p>
      )}
      {liveStatus === "unavailable" && appointments.isSuccess && (
        <div className="doctor-appointments__notice" role="status">
          <span>Sin conexión en vivo. Actualiza la agenda para consultar cambios. </span>
          <button type="button" disabled={appointments.isFetching} onClick={() => void appointments.refetch()}>Actualizar</button>
        </div>
      )}
      {accessDenied ? (
        <p className="doctor-appointments__notice doctor-appointments__notice--error" role="alert">
          Tu cuenta perdió el acceso a esta agenda.
        </p>
      ) : appointments.isError && (
        <div className="doctor-appointments__notice doctor-appointments__notice--error" role="alert">
          <p>{appointments.data ? "No se pudieron actualizar tus citas. Se muestran los datos de la última consulta." : "No se pudieron cargar tus citas."}</p>
          <button type="button" disabled={appointments.isFetching} onClick={() => void appointments.refetch()}>Reintentar</button>
        </div>
      )}
      <AppointmentCalendar
        appointments={visibleAppointments}
        onMonthChange={(start, end) => setRange((current) =>
          current?.start === start && current.end === end ? current : { start, end },
        )}
        onSelectAppointment={({ id }) => setSelectedId(id)}
      />
      {selected && <AppointmentDetails key={selected.id} appointment={selected} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}
