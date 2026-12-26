import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { prepareRealtimeQueries, recoverRealtimeQueries } from "../src/lib/realtime/queryRecovery.ts";

test("la primera suscripción prepara caché y habilita una sola consulta", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  t.after(() => client.clear());
  const key = ["appointment-stats", 2];
  client.setQueryData(key, "cached");
  let requests = 0;
  const options = {
    queryKey: key, queryFn: async () => { requests++; return "fresh"; }, staleTime: Infinity,
  };
  const observer = new QueryObserver(client, { ...options, enabled: false });
  t.after(observer.subscribe(() => {}));
  await prepareRealtimeQueries(client, [key]);
  assert.equal(requests, 0);
  observer.setOptions({ ...options, enabled: true });
  await observer.refetch({ cancelRefetch: false });
  assert.equal(requests, 1);
  assert.equal(client.getQueryData(key), "fresh");
});

test("al reconectar descarta peticiones previas y consulta datos posteriores a la conexión", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  t.after(() => client.clear());
  const key = ["appointments", 2];
  let requests = 0;
  let aborted = false;
  let resolveOld!: (value: string) => void;
  const old = new Promise<string>((resolve) => { resolveOld = resolve; });
  const observer = new QueryObserver(client, {
    queryKey: key,
    queryFn: ({ signal }) => {
      requests++;
      if (requests === 1) {
        signal.addEventListener("abort", () => { aborted = true; });
        return old;
      }
      return Promise.resolve("recovered");
    },
  });
  t.after(observer.subscribe(() => {}));
  await recoverRealtimeQueries(client, [key], new AbortController().signal);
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
