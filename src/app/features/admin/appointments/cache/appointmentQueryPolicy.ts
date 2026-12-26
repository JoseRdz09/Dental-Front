const CACHE_TIME = 30 * 60_000;

export const APPOINTMENT_POLL_INTERVAL = 30_000;
export const APPOINTMENT_STATS_INTERVAL = 60_000;

export function appointmentListPolicy(connected: boolean) {
  return {
    staleTime: connected ? Infinity : APPOINTMENT_POLL_INTERVAL,
    gcTime: CACHE_TIME,
    refetchOnReconnect: false,
  } as const;
}

/** Counts also change as appointments pass their start time, without an event. */
export const appointmentStatsPolicy = {
  staleTime: APPOINTMENT_STATS_INTERVAL,
  gcTime: CACHE_TIME,
  refetchOnReconnect: false,
} as const;
