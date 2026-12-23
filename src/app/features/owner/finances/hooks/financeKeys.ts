export const financeKeys = {
  categories: ["finance", "categories"] as const,
  summaries: ["finance", "summary"] as const,
  expenseLists: ["finance", "expenses"] as const,

  summary: (month: string, clinicId: string) =>
    [...financeKeys.summaries, month, clinicId] as const,

  expenses: (filters: {
    month: string;
    clinicId: string;
    status: string;
    search: string;
  }) => [...financeKeys.expenseLists, filters] as const,
};
