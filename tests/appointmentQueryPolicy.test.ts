import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import {
  appointmentListPolicy,
  appointmentStatsPolicy,
} from "../src/app/features/admin/appointments/cache/appointmentQueryPolicy.ts";
import { appointmentKeys } from "../src/app/features/admin/appointments/queryKeys/appointmentKeys.ts";
import { prepareRealtimeQueries, recoverRealtimeQueries } from "../src/lib/realtime/queryRecovery.ts";

test("volver al calendario conectado reconcilia una lectura vencida aunque falte un aviso", async (t) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const key = appointmentKeys.list(2, "2026-12-01", "2027-01-01");
  let requests = 0;
  const options = {
    queryKey: key,
    queryFn: async () => { requests++; return ["appointment"]; },
    ...appointmentListPolicy(true),
  };

  await prepareRealtimeQueries(client, [appointmentKeys.clinic(2)]);
  const first = new QueryObserver(client, options);
  const leave = first.subscribe(() => {});
  await setImmediate();
  assert.equal(requests, 1);
  leave();
  client.setQueryData(key, ["appointment"], { updatedAt: Date.now() - 120_000 });

  const returning = new QueryObserver(client, options);
  returning.subscribe(() => {});
  t.after(() => { returning.destroy(); client.clear(); });
  await setImmediate();
  assert.equal(requests, 2);
  assert.deepEqual(returning.getCurrentResult().data, ["appointment"]);
});

test("un cambio recibido fuera de la pantalla se conserva al volver sin otra petición", async (t) => {
  const client = new QueryClient();
  const key = appointmentKeys.list(2, "2026-12-01", "2027-01-01");
  client.setQueryData(key, ["before"]);
  let requests = 0;
  const options = {
    queryKey: key,
    queryFn: async () => { requests++; return ["server"]; },
    ...appointmentListPolicy(true),
  };
  const first = new QueryObserver(client, options);
  first.subscribe(() => {})();
  client.setQueryData(key, ["changed while away"]);

  const returning = new QueryObserver(client, options);
  returning.subscribe(() => {});
  t.after(() => { returning.destroy(); client.clear(); });
  await setImmediate();
  assert.equal(requests, 0);
  assert.deepEqual(returning.getCurrentResult().data, ["changed while away"]);
});

test("reconectar invalida los rangos inactivos y los actualiza al volver", async (t) => {
  const client = new QueryClient();
  const key = appointmentKeys.list(2, "2026-12-01", "2027-01-01");
  client.setQueryData(key, ["outdated"]);
  await recoverRealtimeQueries(client, [appointmentKeys.clinic(2)], new AbortController().signal);
  let requests = 0;
  const observer = new QueryObserver(client, {
    queryKey: key,
    queryFn: async () => { requests++; return ["recovered"]; },
    ...appointmentListPolicy(true),
  });
  observer.subscribe(() => {});
  t.after(() => { observer.destroy(); client.clear(); });
  await setImmediate();
  assert.equal(requests, 1);
  assert.deepEqual(observer.getCurrentResult().data, ["recovered"]);
});

test("otra clínica o un rango nuevo consulta sus propios datos", async (t) => {
  const client = new QueryClient();
  const observers: Array<{ destroy(): void }> = [];
  t.after(() => {
    for (const observer of observers) observer.destroy();
    client.clear();
  });
  client.setQueryData(appointmentKeys.list(2, "2026-12-01", "2027-01-01"), ["clinic 2"]);
  let requests = 0;
  for (const key of [
    appointmentKeys.list(3, "2026-12-01", "2027-01-01"),
    appointmentKeys.list(2, "2027-01-01", "2027-02-01"),
  ]) {
    const observer = new QueryObserver(client, {
      queryKey: key,
      queryFn: async () => { requests++; return ["new range"]; },
      ...appointmentListPolicy(true),
    });
    observers.push(observer);
    observer.subscribe(() => {});
    await setImmediate();
    assert.deepEqual(observer.getCurrentResult().data, ["new range"]);
  }
  assert.equal(requests, 2);
});

test("sin conexión en vivo se vuelve a consultar una agenda vencida", async (t) => {
  const client = new QueryClient();
  const key = appointmentKeys.list(2, "2026-12-01", "2027-01-01");
  client.setQueryData(key, [], { updatedAt: Date.now() - 60_000 });
  let requests = 0;
  const observer = new QueryObserver(client, {
    queryKey: key,
    queryFn: async () => { requests++; return ["updated"]; },
    ...appointmentListPolicy(false),
  });
  observer.subscribe(() => {});
  t.after(() => { observer.destroy(); client.clear(); });
  await setImmediate();
  assert.equal(requests, 1);
});

test("las estadísticas reutilizan datos recientes y renuevan los vencidos por tiempo", async (t) => {
  const client = new QueryClient();
  const key = appointmentKeys.stats(2);
  const stats = { today: 1, pending: 0, upcoming: 1, cancelled: 0, next_refresh_in_ms: 120_000 };
  client.setQueryData(key, stats, { updatedAt: Date.now() - 90_000 });
  let requests = 0;
  const options = {
    queryKey: key,
    queryFn: async () => { requests++; return { ...stats, today: 2 }; },
    ...appointmentStatsPolicy(true),
  };
  const recent = new QueryObserver(client, options);
  const leave = recent.subscribe(() => {});
  await setImmediate();
  assert.equal(requests, 0);
  leave();
  client.setQueryData(key, stats, { updatedAt: Date.now() - stats.next_refresh_in_ms - 1 });

  const expired = new QueryObserver(client, options);
  expired.subscribe(() => {});
  t.after(() => { expired.destroy(); client.clear(); });
  await setImmediate();
  assert.equal(requests, 1);
  assert.deepEqual(expired.getCurrentResult().data, { ...stats, today: 2 });
});

test("las estadísticas esperan hasta el vencimiento con Reverb y conservan un sondeo más lento sin conexión", () => {
  const data = { today: 1, pending: 0, upcoming: 1, cancelled: 0, next_refresh_in_ms: 7_200_000 };
  const query = { state: { data, dataUpdatedAt: 100_000, status: "success" as const } };
  const connected = appointmentStatsPolicy(true);
  const disconnected = appointmentStatsPolicy(false);

  assert.equal(connected.refetchInterval(query, 110_000), 7_190_000);
  assert.equal(disconnected.refetchInterval(query, 110_000), 50_000);
  assert.equal(disconnected.refetchInterval({ state: { ...query.state, data: { ...data, next_refresh_in_ms: 15_000 } } }, 110_000), 5_000);
  assert.equal(connected.refetchInterval({ state: { ...query.state, data: { ...data, next_refresh_in_ms: undefined } } }, 110_000), 50_000);
  assert.equal(connected.refetchInterval({ state: { ...query.state, status: "error" } }, 110_000), 60_000);
});
