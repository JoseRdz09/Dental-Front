import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { appointmentStatsPolicy } from "../cache/appointmentQueryPolicy";
import { NO_CLINIC_MESSAGE } from "../constants/AppointmentConstants";
import { appointmentKeys } from "../queryKeys/appointmentKeys";
import { getAppointmentStats } from "../services/appointmentService";
import { required } from "../utils/appointmentUtils";
import type { useAppointmentLiveStatus } from "./AppointmentUpdatesProvider";

export function canPollAppointmentQueries({ state }: { state: { error: unknown } }) {
  return !isAxiosError(state.error) || ![401, 403, 419].includes(state.error.response?.status ?? 0);
}

export function useAppointmentStats(clinicId: number | null, liveStatus: ReturnType<typeof useAppointmentLiveStatus>) {
  const policy = appointmentStatsPolicy(liveStatus === "connected");

  return useQuery({
    queryKey: appointmentKeys.stats(clinicId),
    queryFn: ({ signal }) => getAppointmentStats(required(clinicId, NO_CLINIC_MESSAGE), { signal }),
    enabled: clinicId !== null && liveStatus !== "connecting",
    ...policy,
    refetchOnWindowFocus: canPollAppointmentQueries,
    refetchInterval: (query) => canPollAppointmentQueries(query) ? policy.refetchInterval(query) : false,
  });
}
