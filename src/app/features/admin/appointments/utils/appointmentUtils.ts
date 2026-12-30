import type {
  AppointmentDetail,
  AppointmentPayload,
  CalendarAppointment,
} from "../services/appointmentService";

export function required<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
  return value;
}

export const toTime = (value: string): number => new Date(value).getTime();

export const sortByStart = (list: CalendarAppointment[]): CalendarAppointment[] =>
  [...list].sort((a, b) => toTime(a.start) - toTime(b.start));

export const hasId = (item: { id?: number | string | null }): boolean =>
  item.id !== undefined && item.id !== null;

/**
 * ¿Hay algo que enviar en el PUT? Un pago nuevo cuenta como cambio.
 */
export function hasGeneralChanges(
  original: AppointmentDetail,
  payload: AppointmentPayload,
): boolean {
  return (
    original.patientId !== payload.patient_id ||
    original.dentistUserId !== payload.dentist_user_id ||
    toTime(original.start) !== toTime(payload.start_at) ||
    toTime(original.end) !== toTime(payload.end_at) ||
    original.status !== payload.status ||
    original.details !== payload.notes ||
    payload.payment !== undefined
  );
}
