export const appointmentKeys = {
  all: ["appointments"] as const,

  list: (
    clinicId: number | null,
    start?: string,
    end?: string,
  ) =>
    [
      ...appointmentKeys.all,
      clinicId,
      start ?? null,
      end ?? null,
    ] as const,

  clinic: (clinicId: number | null) =>
    [...appointmentKeys.all, clinicId] as const,

  stats: (clinicId: number | null) =>
    ["appointment-stats", clinicId] as const,

  options: (clinicId: number | null) =>
    ["appointment-options", clinicId] as const,

  detailAll: ["appointment-detail"] as const,

  sync: (clinicId: number | null, appointmentId?: string) =>
    ["appointment-sync", clinicId, ...(appointmentId ? [appointmentId] : [])] as const,

  detail: (
    clinicId: number | null,
    appointmentId: string | null,
  ) =>
    [...appointmentKeys.detailAll, clinicId, appointmentId] as const,

  patientSearch: (clinicId: number | null, search: string) =>
    ["appointment-patient-search", clinicId, search] as const,
};
