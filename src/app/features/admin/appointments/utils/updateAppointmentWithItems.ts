import {
  addAppointmentItems,
  deleteAppointmentItem,
  formValuesToAppointmentPayload,
  updateAppointment,
  type AppointmentDetail,
} from "../services/appointmentService";
import type { AppointmentSubmitValues } from "../types/appointmentForm";
import { CLOSED_STATUSES } from "../constants/AppointmentConstants";
import {
  getNewItemPayload,
  hasGeneralChanges,
  hasId,
  withPaymentSummary,
} from "./appointmentUtils";

interface Params {
  values: AppointmentSubmitValues;
  original: AppointmentDetail;
  clinicId: number;
  /** Se llama si falló a medias: el servidor pudo aplicar cambios. */
  onPartialFailure: (appointmentId: string) => Promise<void>;
}

export async function updateAppointmentWithItems({
  values,
  original,
  clinicId,
  onPartialFailure,
}: Params): Promise<AppointmentDetail> {
  const id = String(values.id);

  if (!values.items || values.items.length === 0) {
    throw new Error("La cita debe tener al menos un concepto.");
  }

  const payload = formValuesToAppointmentPayload(values, clinicId);
  const generalChanged = hasGeneralChanges(original, payload);

  const retainedIds = new Set(
    values.items.filter(hasId).map((item) => Number(item.id)),
  );

  const removedIds = original.items
    .map((item) => Number(item.id))
    .filter((itemId) => !retainedIds.has(itemId));

  const newItems = values.items.filter((item) => !hasId(item)).map(getNewItemPayload);

  // Sin cambios: no se hace ninguna petición.
  if (!generalChanged && removedIds.length === 0 && newItems.length === 0) {
    return original;
  }

  let saved: AppointmentDetail = original;
  let baseItems = original.items;
  let touched = false;

  const saveGeneral = async () => {
    if (!generalChanged) return;

    saved = await updateAppointment(id, payload);
    baseItems = saved.items;
    touched = true;
  };

  // Altas y bajas son independientes: se ejecutan en paralelo.
  const saveItems = async () => {
    const tasks: Promise<void>[] = [];

    if (newItems.length > 0) {
      tasks.push(
        addAppointmentItems(id, newItems).then((items) => {
          baseItems = items;
          touched = true;
        }),
      );
    }

    for (const itemId of removedIds) {
      tasks.push(
        deleteAppointmentItem(id, itemId).then(() => {
          touched = true;
        }),
      );
    }

    await Promise.all(tasks);
  };

  try {
    // El backend no permite editar conceptos de citas cerradas:
    // si pasa a Completada/Cancelada, conceptos primero y PUT (con pago) al final;
    // si se reabre o sigue abierta, primero el estado.
    if (CLOSED_STATUSES.has(values.status)) {
      await saveItems();
      await saveGeneral();
    } else {
      await saveGeneral();
      await saveItems();
    }
  } catch (error) {
    if (touched) {
      await onPartialFailure(id);
    }
    throw error;
  }

  const removedSet = new Set(removedIds);

  return withPaymentSummary({
    ...saved,
    items: baseItems.filter((item) => !removedSet.has(Number(item.id))),
  });
}