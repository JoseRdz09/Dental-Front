import type { AppointmentFormValues } from "../types/appointmentForm";
import type {
  AppointmentDetail,
  AppointmentItemPayload,
  AppointmentPayload,
  PaymentStatus,
} from "../services/appointmentService";

export function required<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
  return value;
}

export const toTime = (value: string): number => new Date(value).getTime();

export const round2 = (n: number): number => Math.round(n * 100) / 100;

export const sortByStart = (list: AppointmentDetail[]): AppointmentDetail[] =>
  [...list].sort((a, b) => toTime(a.start) - toTime(b.start));

export const hasId = (item: { id?: number | string | null }): boolean =>
  item.id !== undefined && item.id !== null;

export function getNewItemPayload(
  item: AppointmentFormValues["items"][number],
): AppointmentItemPayload {
  if (item.type === "treatment") {
    return {
      type: "treatment",
      treatment_id: Number(item.treatmentId),
      quantity: Number(item.quantity),
    };
  }

  return {
    type: item.type,
    description: item.description.trim(),
    quantity: Number(item.quantity),
    unit_price: Number(item.unitPrice),
  };
}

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

/** Recalcula total / saldo / estado de pago a partir de los conceptos finales. */
export function withPaymentSummary(
  appointment: AppointmentDetail,
): AppointmentDetail {
  const total = round2(
    appointment.items.reduce((sum, item) => sum + Number(item.total), 0),
  );
  const balance = round2(Math.max(total - appointment.paidTotal, 0));

  const paymentStatus: PaymentStatus =
    appointment.paidTotal <= 0 ? "unpaid" : balance > 0 ? "partial" : "paid";

  return { ...appointment, total, balance, paymentStatus };
}