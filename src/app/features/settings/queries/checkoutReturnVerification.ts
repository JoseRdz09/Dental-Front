import { queryOptions, type QueryClient, type QueryFilters } from "@tanstack/react-query";
import type { PlanAccess } from "../../plan-access/types/planAccess";
import type { SubscriptionBilling, SubscriptionVerificationStatus } from "../types/subscriptionBilling";

export const checkoutReturnStaleTime = 10_000;

export function refreshInactiveCheckoutAccess(client: QueryClient, filters: QueryFilters) {
  return client.invalidateQueries({
    ...filters,
    type: "active",
    predicate: (query) => (filters.predicate?.(query) ?? true)
      && (query.state.data as PlanAccess | undefined)?.subscription_active === false,
  });
}

export function checkoutReturnVerification(
  organizationId: number,
  returnKey: string,
  billing: SubscriptionBilling | undefined,
  verify: () => Promise<SubscriptionVerificationStatus>,
  refreshAccess: () => Promise<unknown>,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: ["settings", "stripe-return", organizationId, returnKey],
    enabled,
    queryFn: async (): Promise<SubscriptionVerificationStatus | "error" | null> => {
      if (!billing?.enabled || !billing.can_verify) return null;
      try {
        if (billing.status === "managed") {
          await refreshAccess();
          return "up_to_date";
        }
        return await verify();
      } catch {
        return "error";
      }
    },
    // Keep the outcome of this return, including failures, when React remounts the panel.
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}
