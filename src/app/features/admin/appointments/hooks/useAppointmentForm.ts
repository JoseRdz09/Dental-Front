import { useRef, useState } from "react";
import type { FormEvent } from "react";

import { useDialogFeedback } from "./useDialogFeedback";
import { toCents } from "../../payment/components/AppointmentPaymentFields";
import type {
  AppointmentFormValues,
  AppointmentFormItem,
  AppointmentSubmitValues,
  PaymentFormValues,
} from "../types/appointmentForm";
import type { ApiAppointmentOptions } from "../services/appointmentService";
import {
  LOCKED_MESSAGES,
  PAYABLE_STATUS,
  buildItemRows,
  buildSubmitValues,
  formatCurrency,
  getAppointmentError,
  getEstimatedTotal,
  getScheduleLimits,
  getValidationError,
  normalizeValues,
} from "../utils/appointmentForm";

interface Params {
  mode: "create" | "edit";
  initialValues: AppointmentFormValues;
  treatments: ApiAppointmentOptions["treatments"];
  alreadyPaid: number;
  onSubmit: (values: AppointmentSubmitValues) => Promise<void> | void;
}

export function useAppointmentForm({
  mode,
  initialValues,
  treatments,
  alreadyPaid,
  onSubmit,
}: Params) {
  const feedback = useDialogFeedback();
  const [values, setValues] = useState(() => normalizeValues(initialValues));
  const [originalItemIds] = useState(() => initialValues.items.flatMap(
    (item) => item.id == null ? [] : [item.id],
  ));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [confirmZero, setConfirmZero] = useState(false);
  // Una sola clave por apertura del modal: los reintentos no duplican el pago.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const isEdit = mode === "edit";
  // Se evalúa contra el estado ORIGINAL de la cita.
  const lockedMessage = isEdit
    ? (LOCKED_MESSAGES[initialValues.status] ?? null)
    : null;
  const readOnly = lockedMessage !== null;
  const locked = saving || readOnly;

  const schedule = getScheduleLimits(values, initialValues, isEdit, readOnly);
  const rows = buildItemRows(values.items, treatments);
  const total = getEstimatedTotal(rows);
  const pendingCents = Math.max(toCents(total) - toCents(alreadyPaid), 0);

  /* ---------- Acciones ---------- */

  const update = (
    recipe: (prev: AppointmentFormValues) => AppointmentFormValues,
  ) => {
    if (readOnly) return;
    setValues(recipe);
    setError(null);
  };

  const patch = (changes: Partial<AppointmentFormValues>) =>
    update((prev) => ({ ...prev, ...changes }));

  const patchPayment = (changes: Partial<PaymentFormValues>) =>
    update((prev) => ({
      ...prev,
      payment: { ...prev.payment, ...changes },
    }));

  const addItem = (item: AppointmentFormItem) => {
    if (locked) return;
    const [row] = buildItemRows([item], treatments);
    const label = item.type === "treatment" ? "Tratamiento" : "Cargo adicional";
    feedback.itemAdded(`${label} agregado · ${row.description} · ${formatCurrency(row.total)}. Falta guardar.`);
    update((prev) => ({ ...prev, items: [...prev.items, item] }));
  };

  const removeItem = (index: number) => {
    if (locked || !rows[index]) return;
    update((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const changeDate = (date: string) => {
    const { today, nextSlotIsToday, nextSlotTime } = schedule;
    const clearTimes =
      date === today &&
      (!nextSlotIsToday ||
        !values.startTime ||
        values.startTime < nextSlotTime);

    patch({ date, ...(clearTimes ? { startTime: "", endTime: "" } : {}) });
  };

  const changeStartTime = (startTime: string) =>
    patch({
      startTime,
      endTime: values.endTime > startTime ? values.endTime : "",
    });

  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;

    try {
      setSaving(true);
      setError(null);
      const submitted = buildSubmitValues(values, initialValues, isEdit, idempotencyKey);
      await onSubmit(isEdit ? { ...submitted, originalItemIds } : submitted);
    } catch (err: unknown) {
      console.error("Error al guardar la cita:", err);
      setError(getAppointmentError(err));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (locked) return;

    const fields = new FormData(e.currentTarget);
    if (fields.get("extra-description") || fields.get("extra-price")) {
      setError("Agrega el cargo adicional o cancélalo antes de guardar la cita.");
      return;
    }

    const validationError = getValidationError(values, {
      initial: initialValues,
      isEdit,
      pendingCents,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    // Completada sin ningún cobro: primero se pide confirmación.
    const amount = values.payment.amount.trim();
    const noCharge =
      alreadyPaid <= 0 && (amount === "" || toCents(amount) === 0);

    if (values.status === PAYABLE_STATUS && noCharge) {
      setConfirmZero(true);
      return;
    }

    void save();
  };

  const confirmZeroSave = () => {
    setConfirmZero(false);
    void save();
  };

  const cancelZeroSave = () => setConfirmZero(false);

  return {
    values,
    error,
    saving,
    isEdit,
    readOnly,
    locked,
    lockedMessage,
    schedule,
    rows,
    total,
    pendingCents,
    feedback,
    setError,
    patch,
    patchPayment,
    addItem,
    removeItem,
    changeDate,
    changeStartTime,
    submit,
    confirmZero,
    confirmZeroSave,
    cancelZeroSave,
  };
}
