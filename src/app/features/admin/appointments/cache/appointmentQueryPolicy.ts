import type { QueryState } from "@tanstack/react-query";
import type { ApiAppointmentStats } from "../services/appointmentService";

const CACHE_TIME = 30 * 60_000;

export const APPOINTMENT_POLL_INTERVAL = 30_000;
const STATS_FALLBACK_INTERVAL = 60_000;
const MIN_STATS_INTERVAL = 1_000;

export function appointmentListPolicy(connected: boolean) {
  return {
    staleTime: connected ? Infinity : APPOINTMENT_POLL_INTERVAL,
    gcTime: CACHE_TIME,
    refetchOnReconnect: false,
  } as const;
}

type StatsQuery = { state: Pick<QueryState<ApiAppointmentStats>, "data" | "dataUpdatedAt" | "status"> };

export function appointmentStatsPolicy(connected: boolean) {
  const staleTime = ({ state }: StatsQuery) => {
    const delay = state.data?.next_refresh_in_ms ?? STATS_FALLBACK_INTERVAL;
    return connected ? delay : Math.min(delay, STATS_FALLBACK_INTERVAL);
  };

  return {
    staleTime,
    gcTime: CACHE_TIME,
    refetchOnReconnect: false,
    refetchInterval: (query: StatsQuery, now = Date.now()) => {
      if (query.state.status !== "success") return STATS_FALLBACK_INTERVAL;
      return Math.max(MIN_STATS_INTERVAL, query.state.dataUpdatedAt + staleTime(query) - now);
    },
  } as const;
}
