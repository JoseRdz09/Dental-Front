type ReceivablesParams = {
  page: number;
  perPage?: number;
  search: string;
  sortBy: "oldest" | "amount" | "name";
};

export const patientAccountKeys = {
  accounts: (clinicId: number | null) => ["patient-account", clinicId] as const,
  sync: (clinicId: number, patientId?: number) =>
    ["payment-sync", clinicId, ...(patientId === undefined ? [] : [patientId])] as const,
  account: (
    clinicId: number | null,
    patientId: number | null,
  ) => ["patient-account", clinicId, patientId] as const,

  receivables: (
    clinicId: number | null,
    params?: ReceivablesParams,
  ) => params ? ["receivables", clinicId, params] as const : ["receivables", clinicId] as const,
};
