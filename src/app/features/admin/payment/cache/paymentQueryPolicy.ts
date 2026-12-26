export const PAYMENT_POLL_INTERVAL = 30_000;
export const PAYMENT_SEARCH_DELAY = 300;

/** A connected clinic stream invalidates accounts and lists when balances change. */
export function paymentQueryPolicy(connected: boolean) {
  return {
    staleTime: connected ? Infinity : 15_000,
    gcTime: 30 * 60_000,
    refetchOnReconnect: false,
  } as const;
}
