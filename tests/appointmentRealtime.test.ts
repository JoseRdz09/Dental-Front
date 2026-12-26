import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { appointmentKeys } from "../src/app/features/admin/appointments/queryKeys/appointmentKeys.ts";
import { createAppointmentRealtimeSync } from "../src/app/features/admin/appointments/cache/appointmentRealtime.ts";
import type { AppointmentDetail } from "../src/app/features/admin/appointments/services/appointmentService.ts";

function appointment(id = "3707", start = "2026-12-22T14:00:00Z"): AppointmentDetail {
  return {
    id, start, end: new Date(Date.parse(start) + 30 * 60_000).toISOString(),
    title: "Consulta", patientId: 1, patientName: "Paciente", dentistUserId: 1,
    dentist: "Dentista", treatment: "Consulta", status: "Confirmada", details: "",
    items: [], total: 100, paidTotal: 0, balance: 100, paymentStatus: "unpaid",
  };
}

function snapshot(value = appointment(), today = 1) {
  return { appointment: value, stats: { today, pending: 0, upcoming: today, cancelled: 0 } };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

const week = appointmentKeys.list(2, "2026-12-21T00:00:00Z", "2026-12-28T00:00:00Z");
const nextWeek = appointmentKeys.list(2, "2026-12-28T00:00:00Z", "2027-01-04T00:00:00Z");

test("actualiza solo la cita recibida y sus estadísticas, sin recargar listados", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const otherClinic = appointmentKeys.list(3, week[2]!, week[3]!);
  client.setQueryData(week, [appointment("3706")]);
  client.setQueryData(otherClinic, [appointment("3706")]);
  let requests = 0;
  const changed = appointment();
  const sync = createAppointmentRealtimeSync(client, 2, async (id) => {
    requests++;
    assert.equal(id, changed.id);
    return snapshot(changed);
  });
  await sync.refresh(changed.id);
  assert.equal(requests, 1);
  assert.deepEqual(client.getQueryData<AppointmentDetail[]>(week)?.map((item) => item.id), ["3706", "3707"]);
  assert.equal(client.getQueryData<AppointmentDetail[]>(otherClinic)?.length, 1);
  assert.deepEqual(client.getQueryData(appointmentKeys.detail(2, changed.id)), changed);
  assert.deepEqual(client.getQueryData(appointmentKeys.stats(2)), snapshot().stats);
});

test("reprogramar mueve la cita entre rangos cacheados y no la duplica", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, [appointment()]);
  client.setQueryData(nextWeek, []);
  const changed = appointment("3707", "2026-12-29T14:00:00Z");
  const sync = createAppointmentRealtimeSync(client, 2, async () => snapshot(changed));
  await sync.refresh(changed.id);
  await sync.refresh(changed.id);
  assert.deepEqual(client.getQueryData(week), []);
  assert.deepEqual(client.getQueryData(nextWeek), [changed]);
});

test("una ráfaga de avisos descarta la primera respuesta y consulta la versión final una sola vez", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, []);
  const first = deferred<ReturnType<typeof snapshot>>();
  const latest = snapshot({ ...appointment(), details: "Último cambio" }, 2);
  let requests = 0;
  const sync = createAppointmentRealtimeSync(client, 2, () => ++requests === 1 ? first.promise : Promise.resolve(latest));
  const pending = sync.refresh("3707");
  assert.equal(sync.refresh("3707"), pending);
  assert.equal(sync.refresh("3707"), pending);
  first.resolve(snapshot());
  await pending;
  assert.equal(requests, 2);
  assert.deepEqual(client.getQueryData(week), [latest.appointment]);
});

test("respuestas de citas distintas fuera de orden no retroceden las estadísticas", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, []);
  const first = deferred<ReturnType<typeof snapshot>>();
  const second = deferred<ReturnType<typeof snapshot>>();
  const sync = createAppointmentRealtimeSync(client, 2, (id) => id === "3707" ? first.promise : second.promise);
  const firstTask = sync.refresh("3707");
  const secondTask = sync.refresh("3708");
  second.resolve(snapshot(appointment("3708"), 2));
  await secondTask;
  first.resolve(snapshot(appointment(), 1));
  await firstTask;
  assert.equal(client.getQueryData<AppointmentDetail[]>(week)?.length, 2);
  assert.deepEqual(client.getQueryData(appointmentKeys.stats(2)), snapshot(appointment(), 2).stats);
});

test("cambiar de clínica descarta la respuesta pendiente", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, []);
  const response = deferred<ReturnType<typeof snapshot>>();
  const sync = createAppointmentRealtimeSync(client, 2, () => response.promise);
  const pending = sync.refresh("3707");
  sync.dispose();
  response.resolve(snapshot());
  await pending;
  assert.deepEqual(client.getQueryData(week), []);
  assert.equal(client.getQueryData(appointmentKeys.stats(2)), undefined);
});

test("un guardado local puede cancelar una respuesta anterior sin que sobrescriba la cita", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const response = deferred<ReturnType<typeof snapshot>>();
  const sync = createAppointmentRealtimeSync(client, 2, () => response.promise);
  const pending = sync.refresh("3707");
  await client.cancelQueries({ queryKey: appointmentKeys.sync(2, "3707") });
  const saved = { ...appointment(), details: "Guardado local" };
  client.setQueryData(week, [saved]);
  response.resolve(snapshot());
  await pending;
  assert.deepEqual(client.getQueryData(week), [saved]);
});
