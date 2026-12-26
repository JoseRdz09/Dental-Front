import type { QueryClient } from "@tanstack/react-query";
import type { AppointmentDetail } from "../services/appointmentService";
import { appointmentKeys  } from "../queryKeys/appointmentKeys.ts";
import { sortByStart, toTime } from "../utils/appointmentUtils.ts";

function overlapsRange(
  appointment: Pick<AppointmentDetail, "start" | "end">,
  rangeStart: string | null,
  rangeEnd: string | null,
): boolean {
  if (!rangeStart || !rangeEnd) return false;

  return (
    toTime(appointment.start) < toTime(rangeEnd) &&
    toTime(appointment.end) > toTime(rangeStart)
  );
}

/**
 * Inserta o reemplaza la cita en todos los rangos cacheados donde cae,
 * y la quita de los rangos donde ya no le corresponde.
 */
export function upsertAppointmentInCache(
  queryClient: QueryClient,
  clinicId: number,
  appointment: AppointmentDetail,
): void {
  const entries = queryClient.getQueriesData<AppointmentDetail[]>({
    queryKey: appointmentKeys.clinic(clinicId),
  });

  for (const [key, list] of entries) {
    if (!list) continue;

    const [, , rangeStart, rangeEnd] = key as readonly [
      string,
      number | null,
      string | null,
      string | null,
    ];

    const exists = list.some((item) => item.id === appointment.id);

    if (overlapsRange(appointment, rangeStart, rangeEnd)) {
      queryClient.setQueryData<AppointmentDetail[]>(
        key,
        sortByStart(
          exists
            ? list.map((item) => (item.id === appointment.id ? appointment : item))
            : [...list, appointment],
        ),
      );
    } else if (exists) {
      queryClient.setQueryData<AppointmentDetail[]>(
        key,
        list.filter((item) => item.id !== appointment.id),
      );
    }
  }
}

export function findAppointmentInCache(
  queryClient: QueryClient,
  clinicId: number,
  appointmentId: string,
): AppointmentDetail | null {
  const entries = queryClient.getQueriesData<AppointmentDetail[]>({
    queryKey: appointmentKeys.clinic(clinicId),
  });

  for (const [, list] of entries) {
    const found = list?.find((item) => item.id === appointmentId);
    if (found) return found;
  }

  return (
    queryClient.getQueryData<AppointmentDetail>(
      appointmentKeys.detail(clinicId, appointmentId)
    ) ?? null
  );
}
