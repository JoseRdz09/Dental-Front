import {
  formValuesToAppointmentPayload,
  mapFormItemToPayload,
  updateAppointment,
  type AppointmentDetail,
} from "../services/appointmentService";
import type { AppointmentSubmitValues } from "../types/appointmentForm";
import { hasGeneralChanges, hasId } from "./appointmentUtils";

interface Params {
  values: AppointmentSubmitValues;
  original: AppointmentDetail;
  clinicId: number;
}

export async function updateAppointmentWithItems({
  values,
  original,
  clinicId,
}: Params): Promise<{ appointment: AppointmentDetail; updated: boolean }> {
  const id = String(values.id);

  if (!values.items || values.items.length === 0) {
    throw new Error("La cita debe tener al menos un concepto.");
  }

  const payload = formValuesToAppointmentPayload(values, clinicId);
  const generalChanged = hasGeneralChanges(original, payload);

  const retainedIds = new Set(
    values.items.filter(hasId).map((item) => Number(item.id)),
  );

  const originalItemIds = values.originalItemIds ?? original.items.map((item) => item.id);
  const removedIds = originalItemIds.filter((itemId) => !retainedIds.has(itemId));

  const newItems = values.items.filter((item) => !hasId(item)).map(mapFormItemToPayload);

  // Sin cambios: no se hace ninguna petición.
  if (!generalChanged && removedIds.length === 0 && newItems.length === 0) {
    return { appointment: original, updated: false };
  }

  const appointment = await updateAppointment(id, {
    ...payload,
    items: newItems,
    remove_item_ids: removedIds,
    expected_item_ids: originalItemIds,
  });
  return { appointment, updated: true };
}
