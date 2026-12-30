
export interface Organization {
  id: number;
  name: string;
  logo_url: string | null;
}

export interface OrganizationResponse {
  organization: Organization;
  subscription: OrganizationSubscription | null;
  checkout_url: string | null;
}

export interface OrganizationSubscription {
  plan: { id: number; name: string } | null;
  status: "draft" | "scheduled" | "active" | "expired" | "cancelled";
  starts_on: string;
  ends_on: string;
  starts_at?: string | null;
  ends_at?: string | null;
  billing_provider?: "stripe" | "manual";
  manual_kind?: "courtesy" | "external_payment" | null;
}

export interface UpdateOrganizationResponse {
  message: string;
  organization: Organization;
}
