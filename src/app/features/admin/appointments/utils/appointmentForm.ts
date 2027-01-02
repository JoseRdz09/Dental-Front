// Lógica pura: sin React, fácil de probar.
import { paymentCents as parsePaymentCents, toCents } from "../../payment/components/AppointmentPaymentFields";
import type {
  AppointmentFormValues,
  AppointmentFormItem,
  AppointmentSubmitValues,
  PaymentFormValues,
  ApiError,
} from "../types/appointmentForm";
import type { ApiAppointmentOptions } from "../services/appointmentService";

export const STEP = 5;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Debe coincidir con el valor de STATUS_OPTIONS / AppointmentStatus. */
export const PAYABLE_STATUS = "Completada";

/** Estados finales: la cita solo se puede consultar. */
export const LOCKED_MESSAGES: Record<string, string> = {
  [PAYABLE_STATUS]: "Esta cita ya fue completada y no se puede modificar.",
  Cancelada: "Esta cita está cancelada y no se puede modificar.",
  "No asistió":
    "El paciente no asistió a esta cita y no se puede modificar.",
};

const EMPTY_PAYMENT: PaymentFormValues = {
  amount: "",
  method: "cash",
  reference: "",
};

const FIELD_LABELS: Record<string, string> = {
  patient_id: "Paciente",
  dentist_user_id: "Dentista",
  clinic_id: "Clínica",
  start_at: "Hora de inicio",
  end_at: "Hora de finalización",
  status: "Estado",
  notes: "Detalles",
  items: "Conceptos",
  expected_item_ids: "Conceptos",
  remove_item_ids: "Conceptos",
  payment: "Pago",
  "payment.amount": "Monto del pago",
  "payment.method": "Método de pago",
  "payment.reference": "Referencia del pago",
  idempotency_key: "Identificador del pago",
};

const STATUS_MESSAGES: Record<number, string> = {
  401: "Tu sesión ha expirado. Inicia sesión nuevamente.",
  403: "No tienes permisos para realizar esta operación.",
  404: "No se encontró la cita o alguno de los recursos seleccionados.",
  409: "Existe un conflicto con el horario seleccionado.",
};

/* ---------- Fechas ---------- */

const pad = (n: number) => String(n).padStart(2, "0");

const getLocalDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const getLocalTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const getNextSlot = (d: Date) => {
  const next = new Date(d);
  const minutes = next.getHours() * 60 + next.getMinutes();
  next.setHours(0, (Math.floor(minutes / STEP) + 1) * STEP, 0, 0);
  return next;
};

const addStep = (time: string) => {
  if (!TIME_RE.test(time)) return "00:00";
  const [h, m] = time.split(":").map(Number);
  const total = (Math.floor((h * 60 + m) / STEP) + 1) * STEP;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
};

const isStepAligned = (time: string) =>
  TIME_RE.test(time) && Number(time.slice(3)) % STEP === 0;

/** Límites de los campos de fecha y hora. */
export const getScheduleLimits = (
  values: AppointmentFormValues,
  initial: AppointmentFormValues,
  isEdit: boolean,
  readOnly: boolean,
) => {
  const now = new Date();
  const today = getLocalDate(now);
  const nextSlot = getNextSlot(now);
  const nextSlotIsToday = getLocalDate(nextSlot) === today;
  const nextSlotTime = getLocalTime(nextSlot);

  const isOriginalDate = isEdit && values.date === initial.date;
  const isOriginalStart =
    isOriginalDate && values.startTime === initial.startTime;
  const isToday = values.date === today;

  return {
    today,
    nextSlotIsToday,
    nextSlotTime,
    minDate: isOriginalDate && initial.date < today ? initial.date : today,
    minStartTime:
      isToday && !isOriginalStart && nextSlotIsToday ? nextSlotTime : "00:00",
    minEndTime: values.startTime ? addStep(values.startTime) : "00:00",
    noMoreSlotsToday:
      !readOnly && isToday && !nextSlotIsToday && !isOriginalStart,
  };
};

export type ScheduleLimits = ReturnType<typeof getScheduleLimits>;

/* ---------- Valores y conceptos ---------- */

export const formatCurrency = (() => {
  const f = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  });
  return (n: number) => f.format(n);
})();

export const normalizeValues = (
  v: AppointmentFormValues,
): AppointmentFormValues => ({
  ...v,
  patientId: v.patientId == null ? null : Number(v.patientId),
  dentistUserId: v.dentistUserId == null ? null : Number(v.dentistUserId),
  payment: v.payment ?? EMPTY_PAYMENT,
  items: (v.items ?? []).map((item): AppointmentFormItem => {
    const quantity = Number(item.quantity) > 0 ? Number(item.quantity) : 1;

    return item.type === "treatment"
      ? {
          ...item,
          treatmentId: Number(item.treatmentId),
          quantity,
        }
      : {
          id: item.id,
          type: item.type,
          description: item.description,
          quantity,
          unitPrice: Number(item.unitPrice),
        };
  }),
});

export const buildItemRows = (
  items: AppointmentFormItem[],
  treatments: ApiAppointmentOptions["treatments"],
) =>
  items.map((item) => {
    if (item.type === "treatment") {
      if (item.savedPrice) {
        return { item, ...item.savedPrice, inactive: false };
      }

      const treatment = treatments.find(
        (t) => Number(t.id) === Number(item.treatmentId),
      );
      const unitPrice = treatment ? Number(treatment.price) : null;
      return {
        item,
        description: treatment?.name ?? `Tratamiento #${item.treatmentId}`,
        unitPrice,
        total: toCents((unitPrice ?? 0) * item.quantity) / 100,
        inactive: !treatment || treatment.is_active === false,
      };
    }
    return {
      item,
      description: item.description,
      unitPrice: Number(item.unitPrice),
      total: toCents(Number(item.unitPrice) * item.quantity) / 100,
      inactive: false,
    };
  });

export type ItemRow = ReturnType<typeof buildItemRows>[number];

export const getEstimatedTotal = (rows: ItemRow[]) =>
  rows.reduce(
    (sum, row) => sum + toCents(row.total),
    0,
  ) / 100;

/* ---------- Validación y envío ---------- */

interface ValidationContext {
  initial: AppointmentFormValues;
  isEdit: boolean;
  pendingCents: number;
}

export const getValidationError = (
  values: AppointmentFormValues,
  { initial, isEdit, pendingCents }: ValidationContext,
): string | null => {
  const { date, startTime, endTime, patientId, items } = values;
  const now = new Date();
  const today = getLocalDate(now);
  const keepingDate = isEdit && date === initial.date;
  const keepingStart = keepingDate && startTime === initial.startTime;
  const keepingEnd = keepingDate && endTime === initial.endTime;

  if (!date) return "Selecciona una fecha para la cita.";
  if (date < today && !keepingDate)
    return "No puedes agendar o reprogramar citas en días pasados.";
  if (patientId === null) return "Selecciona un paciente.";
  if (items.length === 0) return "Agrega al menos un concepto a la cita.";

  for (const item of items) {
    if (!(Number(item.quantity) > 0))
      return "Todos los conceptos deben tener una cantidad válida.";

    if (
      item.type !== "treatment" &&
      (!item.description.trim() ||
        !Number.isFinite(Number(item.unitPrice)) ||
        Number(item.unitPrice) < 0)
    )
      return "Revisa la descripción y el precio de los conceptos adicionales.";
  }

  if (!startTime) return "Selecciona una hora de inicio.";
  if (!endTime) return "Selecciona una hora de finalización.";

  if (!keepingStart && !isStepAligned(startTime))
    return "La hora de inicio debe avanzar en intervalos de 5 minutos.";

  if (!keepingEnd && !isStepAligned(endTime))
    return "La hora de finalización debe avanzar en intervalos de 5 minutos.";

  if (
    date === today &&
    !keepingStart &&
    new Date(`${date}T${startTime}:00`) <= now
  )
    return "La hora de inicio debe ser posterior a la hora actual.";

  if (endTime <= startTime)
    return "La hora de finalización debe ser posterior a la hora de inicio.";

  if (values.status === PAYABLE_STATUS && values.payment.amount.trim() !== "") {
    const cents = parsePaymentCents(values.payment.amount);

    if (!Number.isFinite(cents) || cents < 0)
      return "Ingresa un monto de pago válido.";
    if (cents > pendingCents)
      return "El pago no puede ser mayor al saldo pendiente.";
  }

  return null;
};

export const buildSubmitValues = (
  values: AppointmentFormValues,
  initial: AppointmentFormValues,
  isEdit: boolean,
  idempotencyKey: string,
): AppointmentSubmitValues => {
  const normalized = normalizeValues(values);
  const { amount, method, reference } = values.payment;

  // Si el estado no es "Completada", el pago se ignora.
  const paymentCents =
    values.status === PAYABLE_STATUS && amount.trim() !== ""
      ? toCents(amount)
      : 0;

  return {
    ...normalized,
    // En edición el paciente nunca cambia.
    patientId: isEdit ? initial.patientId : normalized.patientId,
    details: normalized.details.trim(),
    payment:
      paymentCents > 0
        ? {
            amount: paymentCents / 100,
            method,
            reference: method === "cash" ? null : reference.trim() || null,
          }
        : null,
    idempotencyKey,
  };
};

/* ---------- Errores del API ---------- */

export const getAppointmentError = (err: unknown): string => {
  const { response, message } = (
    err && typeof err === "object" ? err : {}
  ) as ApiError;

  const status = response?.status;
  const data = response?.data;

  if (status === 422) {
    const errors = data?.errors;

    const conflict = (
      Array.isArray(errors?.start_at) ? errors.start_at : []
    ).find(
      (m: unknown) =>
        typeof m === "string" &&
        m.toLowerCase().includes("dentista") &&
        m.toLowerCase().includes("cita"),
    );
    if (conflict) return conflict;

    if (errors) {
      const messages = Object.entries(errors).flatMap(([field, msgs]) =>
        ([] as unknown[])
          .concat(msgs)
          .map((m) => `${FIELD_LABELS[field] ?? field}: ${String(m)}`),
      );
      if (messages.length) return messages.join("\n");
      return data?.message ?? "Revisa los datos de la cita.";
    }

    return data?.message ?? "Los datos enviados no son válidos.";
  }

  if (status && STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
  if (status && status >= 500)
    return "Ocurrió un error en el servidor. Inténtalo nuevamente.";

  return (
    data?.message ??
    message ??
    "No se pudo guardar la cita. Inténtalo nuevamente."
  );
};
