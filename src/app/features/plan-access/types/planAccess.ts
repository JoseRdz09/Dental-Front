export type PlanModule =
  | "inventory"
  | "finance"
  | "followups"
  | "notifications"
  | "whatsapp"
  | "prescriptions"
  | "odontogram";

export interface PlanUpgrade {
  plan_name: string;
  additional_monthly_cents: number;
}

export interface PlanAccess {
  subscription_active: boolean;
  plan: { id: number; name: string } | null;
  modules: Record<PlanModule, boolean>;
  next_check_in_ms: number | null;
  upgrades?: Partial<Record<PlanModule, PlanUpgrade>>;
}
