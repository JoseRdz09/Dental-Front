export type StripeInterval = "month" | "year";

export interface SubscriptionMovement {
  id: number;
  kind: "subscription" | "renewal" | "upgrade" | "downgrade" | "period";
  status: "paid" | "failed" | "pending" | "action_required" | "cancelled" | "scheduled" | "removed"
    | "courtesy" | "external_payment" | "changed" | "assigned";
  plan_name: string | null;
  previous_plan_name: string | null;
  amount_mxn_cents: number | null;
  occurred_at: string;
  effective_at: string | null;
}

export interface SubscriptionMovementPage {
  data: SubscriptionMovement[];
  has_more: boolean;
}

export type SubscriptionVerificationStatus = "synchronized" | "up_to_date" | "pending";

export interface SubscriptionPaymentNotice {
  id: string;
  operation: "subscription" | "upgrade";
  status: "paid" | "failed" | "action_required";
  occurred_at: number;
  change_id: string | null;
}

export interface StripeOffer {
  plan_id: number;
  name: string;
  description: string | null;
  amount: string;
  interval: StripeInterval;
}

export interface StripeUpgradeOffer extends StripeOffer {
  modules: string[];
  limits: { clinics: number | null; team_members: number | null; patients: number | null };
}

export interface StripeDowngrade {
  plan_id: number;
  plan_name: string;
  amount: number;
  effective_at: string;
  confirmed: boolean;
  can_discard: boolean;
}

export interface StripeUpgradeQuote {
  id: string;
  plan_name: string;
  amount: number;
  recurring_amount: number;
  interval: StripeInterval;
  expires_at: string;
}

export interface StripeUpgrade {
  id: string;
  status: "pending" | "applied" | "closed";
  payment_url: string | null;
  can_retry: boolean;
}

export type SubscriptionBilling =
  | { enabled: false }
  | {
      enabled: true;
      status: "available" | "covered" | "checkout" | "confirming" | "managed";
      offers: StripeOffer[];
      pending: { plan_id: number; interval: StripeInterval; can_discard: boolean } | null;
      can_manage: boolean;
      can_verify: boolean;
      renewal_payment_url?: string | null;
      payment_notice?: SubscriptionPaymentNotice | null;
      can_change_plan?: boolean;
      current_plan_name?: string | null;
      change_at?: string;
      upgrade_offers?: StripeUpgradeOffer[];
      pending_upgrade?: StripeUpgrade | null;
      downgrade_offers?: StripeUpgradeOffer[];
      pending_downgrade?: StripeDowngrade | null;
    };
