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

export interface BillingRenewal {
  status: "pending" | "grace" | "expired";
  grace_ends_at: string;
}

export interface PlanAccess {
  subscription_active: boolean;
  renewal?: BillingRenewal;
  clinic_ids: number[] | null;
  admin_suspended_clinic_ids: number[];
  clinic_selection?: {
    selected_clinic_id: number | null;
    options: { id: number; name: string; admin_suspended: boolean }[];
  };
  plan: { id: number; name: string } | null;
  modules: Record<PlanModule, boolean>;
  next_check_in_ms: number | null;
  upgrades?: Partial<Record<PlanModule, PlanUpgrade>>;
}
