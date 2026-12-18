export const financeKeys = {
  all: ["finance"] as const,

  categories: (clinicId: string) =>
    [...financeKeys.all, "categories", clinicId] as const,

  summary: (month: string, clinicId: string) =>
    [...financeKeys.all, "summary", month, clinicId] as const,

  expenses: (filters: {
    month: string;
    clinicId: string;
    status: string;
    search: string;
  }) => [...financeKeys.all, "expenses", filters] as const,
};