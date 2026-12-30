import { queryOptions } from "@tanstack/react-query";
import type { SubscriptionBilling } from "../types/subscriptionBilling";

export const stripePlanChangesKey = (organizationId: number) => ["settings", "stripe-plan-changes", organizationId] as const;

export function stripePlanChangesQuery(
  organizationId: number,
  enabled: boolean,
  load: (signal: AbortSignal) => Promise<SubscriptionBilling>,
) {
  return queryOptions({
    queryKey: stripePlanChangesKey(organizationId),
    enabled,
    queryFn: ({ signal }) => load(signal),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
