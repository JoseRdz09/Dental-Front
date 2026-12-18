type ReceivablesParams = {
  page: number;
  perPage?: number;
  search: string;
  sortBy: "oldest" | "amount" | "name";
};

export const patientAccountKeys = {
  account: (
    clinicId: number | null,
    patientId: number | null,
  ) => ["patient-account", clinicId, patientId] as const,

  receivables: (
    clinicId: number | null,
    params?: ReceivablesParams,
  ) => ["receivables", clinicId, params ?? {}] as const,
};