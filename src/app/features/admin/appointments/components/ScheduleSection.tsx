import { STATUS_OPTIONS } from "../constants/Appointmentstatus";
import type { AppointmentFormValues } from "../types/appointmentForm";
import type { ScheduleLimits } from "../utils/appointmentForm";
import SectionHeading from "./SectionHeading";

interface Props {
  values: AppointmentFormValues;
  limits: ScheduleLimits;
  locked: boolean;
  onChange: (changes: Partial<AppointmentFormValues>) => void;
  onDateChange: (date: string) => void;
  onStartTimeChange: (time: string) => void;
}

export default function ScheduleSection({
  values,
  limits,
  locked,
  onChange,
  onDateChange,
  onStartTimeChange,
}: Props) {
  return (
    <section className="appt-section">
      <SectionHeading
        number="02"
        title="Programación"
        description="Fecha y horario de atención."
      />

      <label className="appt-field">
        <span>Fecha</span>
        <input
          type="date"
          value={values.date}
          min={limits.minDate}
          onChange={(e) => onDateChange(e.target.value)}
          disabled={locked}
          required
        />
      </label>

      <div className="appt-time-grid">
        <label className="appt-field">
          <span>Hora de inicio</span>
          <input
            type="time"
            step={300}
            min={limits.minStartTime}
            value={values.startTime}
            onChange={(e) => onStartTimeChange(e.target.value)}
            disabled={locked || limits.noMoreSlotsToday}
            required
          />
        </label>

        <label className="appt-field">
          <span>Hora de finalización</span>
          <input
            type="time"
            step={300}
            min={limits.minEndTime}
            value={values.endTime}
            onChange={(e) => onChange({ endTime: e.target.value })}
            disabled={locked || !values.startTime}
            required
          />
        </label>
      </div>

      <label className="appt-field">
        <span>Estado de la cita</span>
        <select
          value={values.status}
          onChange={(e) =>
            onChange({
              status: e.target.value as AppointmentFormValues["status"],
            })
          }
          disabled={locked}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      {limits.noMoreSlotsToday && (
        <p className="appt-inline-warning" role="status">
          Ya no hay horarios disponibles para hoy. Selecciona otro día.
        </p>
      )}
    </section>
  );
}