export const financeKeys = {
  all: ["finance"] as const,

  clinics: () => [...financeKeys.all, "clinics"] as const,

  categories: () => [...financeKeys.all, "categories"] as const,

  summary: (month: string, clinicId: string) =>
    [...financeKeys.all, "summary", month, clinicId] as const,

  expenses: (filters: {
    month: string;
    clinicId: string;
    status: string;
    search: string;
  }) => [...financeKeys.all, "expenses", filters] as const,
};