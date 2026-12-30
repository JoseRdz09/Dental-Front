import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { cashierSummaryStaleTime, nextCashierBoundary } from "../src/app/features/admin/cashier/cache/cashierQueryPolicy.ts";
import { cashierKeys } from "../src/app/features/admin/cashier/queryKeys/cashierKeys.ts";

test("volver varias veces a caja reutiliza el resumen reciente y un cambio lo actualiza", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const timing = { today: "2026-12-28", next_day_in_ms: 36_000_000, next_schedule_change_in_ms: null };
  let requests = 0;
  const options = {
    queryKey: cashierKeys.summary(2, ""),
    queryFn: async () => { requests++; return timing; },
    staleTime: () => cashierSummaryStaleTime(timing, ""),
  };

  for (let visit = 0; visit < 8; visit++) {
    const observer = new QueryObserver(client, options);
    const leave = observer.subscribe(() => {});
    await setImmediate();
    leave();
  }
  assert.equal(requests, 1);

  const observer = new QueryObserver(client, options);
  t.after(observer.subscribe(() => {}));
  await client.invalidateQueries({ queryKey: cashierKeys.summaries(2) });
  assert.equal(requests, 2);
});

test("el mismo límite de horario conserva su identidad y acorta la vigencia de la caché", () => {
  const timing = { today: "2026-12-28", next_day_in_ms: 36_001_000, next_schedule_change_in_ms: 1_000 };
  const later = { ...timing, next_day_in_ms: 36_000_100, next_schedule_change_in_ms: 100 };

  assert.equal(nextCashierBoundary(timing, "")?.id, nextCashierBoundary(later, timing.today)?.id);
  assert.equal(cashierSummaryStaleTime(later, ""), 100);
  assert.equal(nextCashierBoundary(later, "2026-12-27"), undefined);
});

test("un horario vencido espera al cambio de día y un plazo inválido no programa solicitudes", () => {
  const timing = { today: "2026-12-28", next_day_in_ms: 125, next_schedule_change_in_ms: 0 };

  assert.equal(nextCashierBoundary(timing, "")?.delay, 125);
  assert.equal(nextCashierBoundary({ ...timing, next_day_in_ms: 0 }, ""), undefined);
});
