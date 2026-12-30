import type { CashierSummary } from "../types/cashier";

const SUMMARY_STALE_TIME = 30_000;

type CashierTiming = Pick<CashierSummary, "today" | "next_day_in_ms" | "next_schedule_change_in_ms">;

export function nextCashierBoundary(summary: CashierTiming | undefined, date: string) {
  if (!summary || (date && date !== summary.today)) return;

  const midnight = summary.next_day_in_ms;
  if (!Number.isFinite(midnight) || midnight <= 0) return;

  const schedule = summary.next_schedule_change_in_ms;
  const delay = schedule !== null && Number.isFinite(schedule) && schedule > 0
    ? Math.min(midnight, schedule)
    : midnight;

  // La distancia al cierre del día identifica el mismo límite entre respuestas.
  return { id: `${summary.today}/${midnight - delay}`, delay };
}

export function cashierSummaryStaleTime(summary: CashierTiming | undefined, date: string) {
  return Math.min(SUMMARY_STALE_TIME, nextCashierBoundary(summary, date)?.delay ?? SUMMARY_STALE_TIME);
}
