import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarRange } from "../src/app/features/admin/appointments/utils/calendarRange.ts";

test("el domingo pertenece a la semana que comenzó el lunes del año anterior", () => {
  const sunday = new Date(2027, 0, 3, 15);
  const range = calendarRange(sunday, false);
  assert.equal(Date.parse(range.start), new Date(2026, 11, 28).getTime());
  assert.equal(Date.parse(range.end), new Date(2027, 0, 4).getTime());
  assert.equal(sunday.getHours(), 15);
});

test("la agenda móvil solicita un solo día local con fin exclusivo", () => {
  const range = calendarRange(new Date(2028, 1, 29, 23), true);
  assert.equal(Date.parse(range.start), new Date(2028, 1, 29).getTime());
  assert.equal(Date.parse(range.end), new Date(2028, 2, 1).getTime());
});
