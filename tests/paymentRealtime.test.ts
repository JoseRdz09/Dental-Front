import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { patientAccountKeys } from "../src/app/features/admin/patients/queryKeys/patientAccountKeys.ts";
import { appointmentKeys } from "../src/app/features/admin/appointments/queryKeys/appointmentKeys.ts";
import { applyPatientAccount } from "../src/app/features/admin/payment/cache/paymentCache.ts";
import { createPaymentRealtimeSync } from "../src/app/features/admin/payment/cache/paymentRealtime.ts";
import type { PatientAccount } from "../src/app/features/admin/payment/services/patientAccountService.ts";
import type { AppointmentDetail } from "../src/app/features/admin/appointments/services/appointmentService.ts";

function appointment(id = "3707", patientId = 10): AppointmentDetail {
  return { id, patientId, patientName: "Paciente", title: "Consulta", treatment: "Consulta",
    dentist: "Dentista", dentistUserId: 1, status: "Completada", details: "", items: [],
    start: "2026-12-22T14:00:00Z", end: "2026-12-22T14:30:00Z", total: 100, paidTotal: 0,
    balance: 100, paymentStatus: "unpaid" };
}
function account(paidTotal = 100): PatientAccount {
  return { patientId: 10, patientName: "Paciente", totalDebt: 100 - paidTotal, debts: [], payments: [],
    appointmentBalances: [{ id: 3707, total: 100, paidTotal, balance: 100 - paidTotal }] };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}
const week = appointmentKeys.list(2, "2026-12-21T00:00:00Z", "2026-12-28T00:00:00Z");
const params = { page: 1, search: "", sortBy: "oldest" as const };
const change = { patient_id: 10, appointment_ids: [3707] };

test("el resultado del cobro actualiza el saldo liquidado sin recargar la agenda ni otra clínica", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const outside = appointmentKeys.list(3, week[2]!, week[3]!);
  const otherPatient = appointment("3708", 11);
  client.setQueryData(week, [appointment(), otherPatient]);
  client.setQueryData(outside, [appointment()]);
  client.setQueryData(appointmentKeys.detail(2, "3707"), appointment());
  await applyPatientAccount(client, 2, account());
  const list = client.getQueryData<AppointmentDetail[]>(week)!;
  assert.equal(list[0].balance, 0);
  assert.equal(list[0].paymentStatus, "paid");
  assert.deepEqual(list[1], otherPatient);
  assert.equal(client.getQueryData<AppointmentDetail[]>(outside)![0].balance, 100);
  assert.equal(client.getQueryData<AppointmentDetail>(appointmentKeys.detail(2, "3707"))!.paidTotal, 100);
  assert.deepEqual(client.getQueryData(patientAccountKeys.account(2, 10)), account());
});

test("cancelar un pago devuelve el saldo a pendiente en las citas cacheadas", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, [appointment()]);
  await applyPatientAccount(client, 2, account());
  await applyPatientAccount(client, 2, account(0));
  assert.equal(client.getQueryData<AppointmentDetail[]>(week)![0].paymentStatus, "unpaid");
  assert.equal(client.getQueryData<AppointmentDetail[]>(week)![0].balance, 100);
});

test("la página de adeudos se actualiza con una petición sin descargar cuentas cerradas", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  t.after(() => client.clear());
  const key = patientAccountKeys.receivables(2, params);
  client.setQueryData(key, ["antes"]);
  const outside = patientAccountKeys.receivables(3, params);
  client.setQueryData(outside, ["otra clínica"]);
  let pageRequests = 0;
  const observer = new QueryObserver(client, { queryKey: key, queryFn: async () => { pageRequests++; return ["después"]; } });
  const unsubscribe = observer.subscribe(() => undefined);
  t.after(unsubscribe);
  let accountsRequested = 0;
  const sync = createPaymentRealtimeSync(client, 2, async () => { accountsRequested++; return account(); });
  await sync.refresh(change);
  assert.equal(pageRequests, 1);
  assert.equal(accountsRequested, 0);
  assert.deepEqual(client.getQueryData(key), ["después"]);
  assert.deepEqual(client.getQueryData(outside), ["otra clínica"]);
});

test("una cuenta visible y la agenda comparten una sola consulta del paciente afectado", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  t.after(() => client.clear());
  client.setQueryData(week, [appointment()]);
  const key = patientAccountKeys.account(2, 10);
  client.setQueryData(key, account(0));
  let accountQueries = 0;
  const observer = new QueryObserver(client, { queryKey: key, queryFn: async () => { accountQueries++; return account(); } });
  const unsubscribe = observer.subscribe(() => undefined);
  t.after(unsubscribe);
  let syncQueries = 0;
  const sync = createPaymentRealtimeSync(client, 2, async (patientId, ids) => {
    syncQueries++;
    assert.equal(patientId, 10);
    assert.deepEqual(ids, [3707]);
    return account();
  });
  await sync.refresh(change);
  assert.equal(syncQueries, 1);
  assert.equal(accountQueries, 0);
  assert.equal(client.getQueryData<AppointmentDetail[]>(week)![0].balance, 0);
});

test("los avisos de citas no vuelven a descargar datos de agenda que ya sincroniza su canal", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, [appointment()]);
  let requests = 0;
  const sync = createPaymentRealtimeSync(client, 2, async () => { requests++; return account(); });
  await sync.refresh({ ...change, source: "appointment" });
  assert.equal(requests, 0);
});

test("avisos repetidos durante un cobro descartan la cuenta anterior y conservan el último saldo", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, [appointment()]);
  const first = deferred<PatientAccount>();
  let requests = 0;
  const sync = createPaymentRealtimeSync(client, 2, async () => ++requests === 1 ? first.promise : account());
  const pending = sync.refresh(change);
  await Promise.resolve();
  const next = sync.refresh(change);
  first.resolve(account(30));
  await Promise.all([pending, next]);
  assert.equal(requests, 2);
  assert.equal(client.getQueryData<PatientAccount>(patientAccountKeys.account(2, 10))!.totalDebt, 0);
});

test("cambiar de clínica cancela la consulta y no aplica su respuesta pendiente", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  client.setQueryData(week, [appointment()]);
  const response = deferred<PatientAccount>();
  const sync = createPaymentRealtimeSync(client, 2, async () => response.promise);
  const pending = sync.refresh(change);
  sync.dispose();
  response.resolve(account());
  await pending;
  assert.equal(client.getQueryData<AppointmentDetail[]>(week)![0].balance, 100);
  assert.equal(client.getQueryData(patientAccountKeys.account(2, 10)), undefined);
});

test("la clave de adeudos invalida todas las páginas de una sola clínica", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const first = patientAccountKeys.receivables(2, params);
  const second = patientAccountKeys.receivables(2, { ...params, page: 2 });
  const outside = patientAccountKeys.receivables(3, params);
  for (const key of [first, second, outside]) client.setQueryData(key, []);
  await client.invalidateQueries({ queryKey: patientAccountKeys.receivables(2) });
  assert.equal(client.getQueryState(first)?.isInvalidated, true);
  assert.equal(client.getQueryState(second)?.isInvalidated, true);
  assert.equal(client.getQueryState(outside)?.isInvalidated, false);
});

test("la respuesta de cuenta iniciada antes del cobro no puede restaurar un saldo viejo", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const key = patientAccountKeys.account(2, 10);
  const oldResponse = deferred<PatientAccount>();
  const pending = client.fetchQuery({ queryKey: key, queryFn: () => oldResponse.promise }).catch(() => undefined);
  await applyPatientAccount(client, 2, account());
  oldResponse.resolve(account(0));
  await pending;
  assert.equal(client.getQueryData<PatientAccount>(key)!.totalDebt, 0);
});

test("varios avisos simultáneos comparten la actualización de la página de adeudos", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  t.after(() => client.clear());
  const key = patientAccountKeys.receivables(2, params);
  client.setQueryData(key, []);
  let requests = 0;
  const observer = new QueryObserver(client, { queryKey: key, queryFn: async () => { requests++; return []; } });
  const unsubscribe = observer.subscribe(() => undefined);
  t.after(unsubscribe);
  const sync = createPaymentRealtimeSync(client, 2, async () => account());
  await Promise.all([sync.refresh(change), sync.refresh({ patient_id: 11, appointment_ids: [3708] })]);
  assert.equal(requests, 1);
});
