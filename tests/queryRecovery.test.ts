import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { createRealtimeReadGate, recoverRealtimeQueries } from "../src/lib/realtime/queryRecovery.ts";

test("la primera suscripción prepara el plan y la agenda sin iniciar lecturas duplicadas", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  t.after(() => client.clear());
  const keys = [["plan-access", 1], ["appointments", 2, "week"], ["appointment-stats", 2]];
  const requests: string[] = [];
  const observers = keys.map((queryKey) => {
    client.setQueryData(queryKey, "cached");
    const options = {
      queryKey,
      staleTime: Infinity,
      queryFn: async () => {
        requests.push(String(queryKey[0]));
        return "fresh";
      },
    };
    const observer = new QueryObserver(client, { ...options, enabled: false });
    t.after(observer.subscribe(() => {}));
    return { observer, options };
  });

  const signal = new AbortController().signal;
  const preparePlan = createRealtimeReadGate(client, [["plan-access", 1]], signal);
  const prepareAgenda = createRealtimeReadGate(client, [["appointments", 2], ["appointment-stats", 2]], signal);
  await Promise.all([preparePlan(true), prepareAgenda(true)]);
  assert.deepEqual(requests, []);
  await Promise.all(observers.map(({ observer, options }) => {
    observer.setOptions({ ...options, enabled: true });
    return observer.refetch({ cancelRefetch: false });
  }));
  assert.deepEqual(requests, ["plan-access", "appointments", "appointment-stats"]);
  assert.deepEqual(keys.map((key) => client.getQueryData(key)), ["fresh", "fresh", "fresh"]);
});

test("al reconectar descarta peticiones previas y consulta datos posteriores a la conexión", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  t.after(() => client.clear());
  const key = ["appointments", 2];
  let requests = 0;
  let aborted = false;
  let resolveOld!: (value: string) => void;
  const old = new Promise<string>((resolve) => { resolveOld = resolve; });
  const options = {
    queryKey: key,
    queryFn: ({ signal }: { signal: AbortSignal }) => {
      requests++;
      if (requests === 1) {
        signal.addEventListener("abort", () => { aborted = true; });
        return old;
      }
      return Promise.resolve("recovered");
    },
  };
  const observer = new QueryObserver(client, { ...options, enabled: false });
  t.after(observer.subscribe(() => {}));
  const prepareRead = createRealtimeReadGate(client, [key], new AbortController().signal);
  await prepareRead(false);
  observer.setOptions({ ...options, enabled: true });
  await prepareRead(true);
  resolveOld("outdated");
  await Promise.resolve();
  assert.equal(aborted, true);
  assert.equal(requests, 2);
  assert.equal(client.getQueryData(key), "recovered");
});

test("no recupera consultas después de abandonar la clínica", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const key = ["appointments", 2];
  client.setQueryData(key, "cached");
  const controller = new AbortController();
  const recovery = recoverRealtimeQueries(client, [key], controller.signal);
  controller.abort();
  await recovery;
  assert.equal(client.getQueryState(key)?.isInvalidated, false);
});
