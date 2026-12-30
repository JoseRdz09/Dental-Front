import { queryOptions } from "@tanstack/react-query";
import { checkoutReturnStaleTime } from "./checkoutReturnVerification.ts";

export const subscriptionSettingsKeys = {
  billing: (organizationId: number) => ["settings", "stripe", organizationId] as const,
  organization: (organizationId: number) => ["settings", "organization", organizationId] as const,
  movements: (organizationId: number, page?: number) => page === undefined
    ? ["settings", "subscription-movements", organizationId] as const
    : ["settings", "subscription-movements", organizationId, page] as const,
};

type SubscriptionSettingsKey = ReturnType<(typeof subscriptionSettingsKeys)[keyof typeof subscriptionSettingsKeys]>;

export function subscriptionSettingsQuery<T>(
  queryKey: SubscriptionSettingsKey,
  enabled: boolean,
  returnedFromCheckout: boolean,
  load: (signal?: AbortSignal) => Promise<T>,
) {
  return queryOptions({
    queryKey,
    enabled,
    // The blocked and unlocked views can share the same read during a Checkout return.
    queryFn: (context) => load(returnedFromCheckout ? undefined : context.signal),
    staleTime: returnedFromCheckout ? checkoutReturnStaleTime : 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
