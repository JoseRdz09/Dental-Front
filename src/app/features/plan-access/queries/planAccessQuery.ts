import { api } from "../../../../lib/axios";
import type { PlanAccess } from "../types/planAccess";

export const planAccessKey = ["plan-access"] as const;

export async function getPlanAccess(organizationId: number, signal: AbortSignal): Promise<PlanAccess> {
  const { data } = await api.get<PlanAccess>(`/api/organizations/${organizationId}/plan-access`, { signal });
  return data;
}
