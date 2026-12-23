import { useEffect, useRef, useState } from "react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { CalendarDays, Clock3, FileText, X } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import AppointmentCalendar from "../../../admin/appointments/components/AppoinmentCalendar";
import { getStatusStyle } from "../../../admin/appointments/constants/Appointmentstatus";
import { getDoctorAppointments } from "../../../admin/appointments/services/appointmentService";
import type { Appointment, AppointmentRange } from "../../../admin/appointments/types/appointment";
import { useAuth } from "../../../auth/hooks/useAuth";
import { doctorAppointmentsKey } from "../hooks/useDoctorAppointmentUpdates";
import type { AppointmentsLiveStatus } from "../hooks/useDoctorAppointmentUpdates";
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
        <dl className="doctor-appointment-details__schedule">
          <AppointmentTime label="Inicio" value={appointment.start} />
          <AppointmentTime label="Fin" value={appointment.end} />
        </dl>
        {appointment.details.trim() && (
          <section className="doctor-appointment-details__notes" aria-labelledby="doctor-appointment-notes">
            <h3 id="doctor-appointment-notes"><FileText size={17} aria-hidden="true" />Notas de la cita</h3>
            <p>{appointment.details}</p>
          </section>
        )}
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
  const [range, setRange] = useState<AppointmentRange>();
  const [selectedId, setSelectedId] = useState<string>();
  const appointments = useQuery({
    queryKey: [...doctorAppointmentsKey(user?.id, clinicId), range],
    queryFn: user && clinicId && range
      ? ({ signal }) => getDoctorAppointments(clinicId, range.start, range.end, { signal })
      : skipToken,
    staleTime: 30_000,
    refetchOnWindowFocus: (query) => !isAccessError(query.state.error),
    refetchOnReconnect: (query) => !isAccessError(query.state.error),
    refetchInterval: (query) =>
      liveStatus === "unavailable" && !isAccessError(query.state.error) ? 30_000 : false,
    retry: (count, error) => count < 1 && !isAccessError(error),
  });

  const accessDenied = isAccessError(appointments.error);
  const visibleAppointments = accessDenied ? [] : appointments.data ?? [];
  const selected = visibleAppointments.find(({ id }) => id === selectedId);

  useEffect(() => {
    if (selectedId && !selected && (appointments.isSuccess || accessDenied)) {
      setSelectedId(undefined);
    }
  }, [accessDenied, appointments.isSuccess, selected, selectedId]);

  return (
    <>
      {appointments.isLoading && (
        <p className="doctor-appointments__notice" role="status">Cargando tus citas…</p>
      )}
      {liveStatus === "unavailable" && appointments.isSuccess && (
        <div className="doctor-appointments__notice" role="status">
          <span>Conexión en vivo interrumpida. La agenda se actualiza cada 30 segundos. </span>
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
      {selected && <AppointmentDetails appointment={selected} onClose={() => setSelectedId(undefined)} />}
    </>
  );
}
