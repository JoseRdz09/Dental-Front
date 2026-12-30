import type { Clinic, Organization, PanelRole } from "../../../types/auth";

export const ownerSupportPath = "/owner-support";
export const ownerSettingsPath = "/owner-settings";
export const ownerSubscriptionPath = `${ownerSettingsPath}?tab=organization#suscripcion`;
export const doctorChartPath = "/doctorchart";
export const doctorPatientsPath = "/doctor/patients";
export const doctorTreatmentFollowupPath = "/doctor/treatment-followup";

export const panelHome: Record<PanelRole, string> = {
  owner: "/owner-dashboard",
  clinic_admin: "/dashboard",
  doctor: "/doctor/appointments",
};

export function getPanelRole(
  organizations: Organization[],
  clinics: Clinic[],
): PanelRole | null {
  if (organizations.some(({ role }) => role === "owner")) return "owner";
  if (clinics.some(({ role }) => role === "clinic_admin")) return "clinic_admin";
  if (clinics.some(({ role }) => role === "doctor")) return "doctor";
  return null;
}
