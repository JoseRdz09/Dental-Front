
export type OrganizationRole = "owner";

export type ClinicRole =
  | "clinic_admin"
  | "doctor"
  | "receptionist"
  | "assistant"
  | "cashier";

export type PanelRole = OrganizationRole | Extract<ClinicRole, "clinic_admin" | "doctor">;

export interface Organization {
  id: number;
  name: string;
  logo: string | null;
  role: OrganizationRole;
}

export interface Clinic {
  id: number;
  organization_id: number;
  name: string;
  logo: string | null;
  role: ClinicRole | null;
  plan_suspended?: boolean;
  admin_suspended?: boolean;
}
export interface User {
  id: number;
  name: string;
  email: string;
  organizations: Organization[];
  clinics: Clinic[];
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  user: User;
  organizations: Organization[];
  clinics: Clinic[];
}

export interface MeResponse {
  user: User;
  organizations: Organization[];
  clinics: Clinic[];
}

export interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string[]>;
}
