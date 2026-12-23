
export const inventoryKeys = {
  all: ["inventory"] as const,

  stock: (clinicId: number | null) =>
    [...inventoryKeys.all, "stock", clinicId] as const,

  batches: (clinicId: number | null) =>
    [...inventoryKeys.all, "batches", clinicId] as const,

  reports: (
    clinicId: number | null,
    from: string,
    to: string
  ) =>
    [...inventoryKeys.all, "reports", clinicId, from, to] as const,
};
