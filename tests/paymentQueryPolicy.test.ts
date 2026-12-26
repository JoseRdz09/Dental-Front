import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test, type TestContext } from "node:test";
import { QueryClient, QueryObserver, type QueryObserverOptions } from "@tanstack/react-query";
import { paymentQueryPolicy } from "../src/app/features/admin/payment/cache/paymentQueryPolicy.ts";
import { createPaymentRealtimeSync } from "../src/app/features/admin/payment/cache/paymentRealtime.ts";
import { applyPatientAccount } from "../src/app/features/admin/payment/cache/paymentCache.ts";
import { patientAccountKeys } from "../src/app/features/admin/patients/queryKeys/patientAccountKeys.ts";
import { recoverRealtimeQueries } from "../src/lib/realtime/queryRecovery.ts";
import type { PatientAccount } from "../src/app/features/admin/payment/services/patientAccountService.ts";

const params = { page: 1, perPage: 9, search: "", sortBy: "oldest" as const };
const change = { patient_id: 10, appointment_ids: [] };

function account(totalDebt = 100): PatientAccount {
  return { patientId: 10, patientName: "Paciente", totalDebt, debts: [], payments: [], appointmentBalances: [] };
}

function harness(t: TestContext) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const observers: Array<{ destroy(): void }> = [];
  t.after(() => {
    for (const observer of observers) observer.destroy();
    client.clear();
  });
  return {
    client,
    observe<T>(options: QueryObserverOptions<T>) {
      const observer = new QueryObserver(client, options);
      observers.push(observer);
      observer.subscribe(() => {});
      return observer;
    },
  };
}

test("volver a pagos conectado reutiliza los adeudos después de 15 segundos", async (t) => {
  const { client, observe } = harness(t);
  const key = patientAccountKeys.receivables(2, params);
  let requests = 0;
  const options = {
    queryKey: key,
    queryFn: async () => { requests++; return ["debt"]; },
    ...paymentQueryPolicy(true),
  };
  const first = observe(options);
  await setImmediate();
  assert.equal(requests, 1);
  first.destroy();
  client.setQueryData(key, ["debt"], { updatedAt: Date.now() - 120_000 });

  const returning = observe(options);
  await setImmediate();
  assert.equal(requests, 1);
  assert.deepEqual(returning.getCurrentResult().data, ["debt"]);
});

test("reabrir una cuenta después de cobrar reutiliza los saldos de la respuesta", async (t) => {
  const { client, observe } = harness(t);
  const key = patientAccountKeys.account(2, 10);
  client.setQueryData(key, account());
  await applyPatientAccount(client, 2, account(0));
  let requests = 0;
  const observer = observe({
    queryKey: key,
    queryFn: async () => { requests++; return account(); },
    ...paymentQueryPolicy(true),
  });
  await setImmediate();
  assert.equal(requests, 0);
  assert.equal(observer.getCurrentResult().data?.totalDebt, 0);
});

test("un pago recibido fuera de la pantalla invalida adeudos y los consulta una vez al volver", async (t) => {
  const { client, observe } = harness(t);
  const key = patientAccountKeys.receivables(2, params);
  const outside = patientAccountKeys.receivables(3, params);
  client.setQueryData(key, ["before"]);
  client.setQueryData(outside, ["other clinic"]);
  let accountRequests = 0;
  const sync = createPaymentRealtimeSync(client, 2, async () => { accountRequests++; return account(0); });
  t.after(() => sync.dispose());
  await sync.refresh(change);
  assert.equal(accountRequests, 0);
  assert.equal(client.getQueryState(key)?.isInvalidated, true);
  assert.equal(client.getQueryState(outside)?.isInvalidated, false);

  let requests = 0;
  const observer = observe({
    queryKey: key,
    queryFn: async () => { requests++; return ["after payment"]; },
    ...paymentQueryPolicy(true),
  });
  await setImmediate();
  assert.equal(requests, 1);
  assert.deepEqual(observer.getCurrentResult().data, ["after payment"]);
});

test("una cuenta cerrada afectada por otro pago se actualiza al reabrirla", async (t) => {
  const { client, observe } = harness(t);
  const key = patientAccountKeys.account(2, 10);
  client.setQueryData(key, account());
  let syncRequests = 0;
  const sync = createPaymentRealtimeSync(client, 2, async () => { syncRequests++; return account(0); });
  t.after(() => sync.dispose());
  await sync.refresh(change);
  assert.equal(syncRequests, 0);
  assert.equal(client.getQueryState(key)?.isInvalidated, true);

  let requests = 0;
  const observer = observe({
    queryKey: key,
    queryFn: async () => { requests++; return account(0); },
    ...paymentQueryPolicy(true),
  });
  await setImmediate();
  assert.equal(requests, 1);
  assert.equal(observer.getCurrentResult().data?.totalDebt, 0);
});

test("reconectar descarta la caché de pagos del intervalo sin conexión", async (t) => {
  const { client, observe } = harness(t);
  const accountKey = patientAccountKeys.account(2, 10);
  const listKey = patientAccountKeys.receivables(2, params);
  client.setQueryData(accountKey, account());
  client.setQueryData(listKey, ["old debts"]);
  await recoverRealtimeQueries(client, [patientAccountKeys.accounts(2), patientAccountKeys.receivables(2)], new AbortController().signal);
  assert.equal(client.getQueryState(accountKey)?.isInvalidated, true);
  let requests = 0;
  const observer = observe({
    queryKey: listKey,
    queryFn: async () => { requests++; return ["current debts"]; },
    ...paymentQueryPolicy(true),
  });
  await setImmediate();
  assert.equal(requests, 1);
  assert.deepEqual(observer.getCurrentResult().data, ["current debts"]);
});

test("la caché separa las clínicas, páginas y filtros de adeudos", async (t) => {
  const { client, observe } = harness(t);
  client.setQueryData(patientAccountKeys.receivables(2, params), ["first page"]);
  let requests = 0;
  for (const key of [
    patientAccountKeys.receivables(3, params),
    patientAccountKeys.receivables(2, { ...params, page: 2 }),
    patientAccountKeys.receivables(2, { ...params, search: "Ana" }),
    patientAccountKeys.receivables(2, { ...params, sortBy: "amount" }),
  ]) {
    const observer = observe({
      queryKey: key,
      queryFn: async () => { requests++; return ["matching result"]; },
      ...paymentQueryPolicy(true),
    });
    await setImmediate();
    assert.deepEqual(observer.getCurrentResult().data, ["matching result"]);
  }
  assert.equal(requests, 4);
});

test("sin conexión en vivo una cuenta vencida se vuelve a consultar", async (t) => {
  const { client, observe } = harness(t);
  const key = patientAccountKeys.account(2, 10);
  client.setQueryData(key, account(), { updatedAt: Date.now() - 60_000 });
  let requests = 0;
  const observer = observe({
    queryKey: key,
    queryFn: async () => { requests++; return account(0); },
    ...paymentQueryPolicy(false),
  });
  await setImmediate();
  assert.equal(requests, 1);
  assert.equal(observer.getCurrentResult().data?.totalDebt, 0);
});
