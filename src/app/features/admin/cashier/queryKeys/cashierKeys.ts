export const cashierKeys = {
  summaries: (clinicId: number) => ["cashier", clinicId, "summary"] as const,
  summary: (clinicId: number, date: string) => [...cashierKeys.summaries(clinicId), date] as const,
  breakdown: (clinicId: number, date: string, operatorId: number, cutId?: number) =>
    ["cashier", clinicId, "breakdown", date, operatorId, cutId ?? "live"] as const,
};
