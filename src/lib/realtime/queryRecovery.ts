import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** Mark cached data stale before enabling the initial HTTP reads. */
export function prepareRealtimeQueries(client: QueryClient, keys: readonly QueryKey[]) {
  return Promise.all(keys.map((queryKey) =>
    client.invalidateQueries({ queryKey, refetchType: "none" })));
}

/** A request started before recovery may contain data from the disconnected gap. */
export async function recoverRealtimeQueries(
  client: QueryClient,
  keys: readonly QueryKey[],
  signal: AbortSignal,
) {
  if (signal.aborted) return;
  await Promise.all(keys.map((queryKey) => client.cancelQueries({ queryKey })));
  if (signal.aborted) return;
  await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}
