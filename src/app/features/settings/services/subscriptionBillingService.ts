import { api } from "../../../../lib/axios";
import type { StripeInterval, StripeUpgrade, StripeUpgradeQuote, SubscriptionBilling, SubscriptionMovementPage, SubscriptionVerificationStatus } from "../types/subscriptionBilling";

export async function getSubscriptionMovements(organizationId: number, page: number, signal?: AbortSignal) {
  const { data } = await api.get<SubscriptionMovementPage>(`/api/organizations/${organizationId}/subscription-movements`, {
    signal,
    params: { page },
  });
  return data;
}

function billingPath(organizationId: number) {
  return `/api/organizations/${organizationId}/stripe`;
}

export async function getSubscriptionBilling(organizationId: number, signal?: AbortSignal, includePlanChanges = false) {
  const { data } = await api.get<SubscriptionBilling>(billingPath(organizationId), {
    signal,
    params: { include_plan_changes: Number(includePlanChanges) },
  });
  return data;
}

export async function verifyStripeSubscription(organizationId: number) {
  const { data } = await api.post<{ status: SubscriptionVerificationStatus }>(`${billingPath(organizationId)}/verify`);
  return data.status;
}

export async function startSubscriptionCheckout(organizationId: number, planId: number, interval: StripeInterval) {
  const { data } = await api.post<{ url: string }>(`${billingPath(organizationId)}/checkout`, {
    plan_id: planId,
    interval,
  });
  return data;
}

export async function discardSubscriptionCheckout(organizationId: number) {
  await api.delete(`${billingPath(organizationId)}/checkout`);
}

export async function openSubscriptionPortal(organizationId: number) {
  const { data } = await api.post<{ url: string }>(`${billingPath(organizationId)}/portal`);
  return data;
}

export async function quoteStripeUpgrade(organizationId: number, planId: number) {
  const { data } = await api.post<StripeUpgradeQuote>(`${billingPath(organizationId)}/upgrades`, { plan_id: planId });
  return data;
}

export async function confirmStripeUpgrade(organizationId: number, upgradeId: string) {
  const { data } = await api.post<StripeUpgrade>(`${billingPath(organizationId)}/upgrades/${upgradeId}/confirm`);
  return data;
}

export async function getStripeUpgrade(organizationId: number, upgradeId: string) {
  const { data } = await api.get<StripeUpgrade>(`${billingPath(organizationId)}/upgrades/${upgradeId}`);
  return data;
}

export async function scheduleStripeDowngrade(organizationId: number, planId: number, expected?: { amount: number; periodEnd: number }) {
  await api.post(`${billingPath(organizationId)}/downgrade`, {
    plan_id: planId,
    expected_amount: expected?.amount,
    expected_period_end: expected?.periodEnd,
  });
}

export async function discardStripeDowngrade(organizationId: number) {
  await api.delete(`${billingPath(organizationId)}/downgrade`);
}
