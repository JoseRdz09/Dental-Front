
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
  status: "scheduled" | "active" | "expired" | "cancelled";
  starts_on: string;
  ends_on: string;
}

export interface UpdateOrganizationResponse {
  message: string;
  organization: Organization;
}
