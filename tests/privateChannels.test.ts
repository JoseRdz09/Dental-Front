import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { PRIVATE_SUBSCRIPTION_TIMEOUT_MS, subscribePrivateChannel, type PrivateConnection } from "../src/lib/realtime/privateChannels.ts";
import { watchPlanAccess } from "../src/app/features/plan-access/queries/planAccessStream.ts";

function connection() {
  const channels = new Map<string, {
    subscribed: () => void;
    unavailable: () => void;
    events: Map<string, (payload: unknown) => void>;
  }>();
  let subscriptions = 0;
  let leaves = 0;
  const changes = new Set<(state: string) => void>();
  const echo: PrivateConnection = {
    private(name) {
      subscriptions++;
      const state = { subscribed: () => {}, unavailable: () => {}, events: new Map() };
      channels.set(name, state);
      return {
        listen(event, callback) { state.events.set(event, callback); },
        subscribed(callback) { state.subscribed = callback; },
        error(callback) { state.unavailable = callback; },
      };
    },
    leave(name) { leaves++; channels.delete(name); },
    connector: { onConnectionChange(callback) {
      changes.add(callback);
      return () => { changes.delete(callback); };
    } },
  };
  return { echo, channels, changes, counts: () => ({ subscriptions, leaves }) };
}

function consumer() {
  const received: unknown[] = [];
  let connected = 0;
  let unavailable = 0;
  return {
    event: ".changed", onEvent: (payload: unknown) => { received.push(payload); },
    onSubscribed: () => { connected++; }, onUnavailable: () => { unavailable++; },
    received, counts: () => ({ connected, unavailable }),
  };
}

test("plan-access hace una lectura inicial y recupera solo al reconectar o cambiar el plan", async (t) => {
  const mock = connection();
  const client = new QueryClient();
  const queryKey = ["plan-access", 10, "owner", 1];
  let requests = 0;
  const options = { queryKey, staleTime: Infinity, queryFn: async () => ++requests };
  client.setQueryData(queryKey, 0);
  const observer = new QueryObserver(client, { ...options, enabled: false });
  const unsubscribe = observer.subscribe(() => {});
  const stop = watchPlanAccess(client, queryKey, 1, Promise.resolve(mock.echo), () => {
    observer.setOptions({ ...options, enabled: true });
  });
  t.after(() => { stop(); unsubscribe(); client.clear(); });

  await delay(0);
  assert.equal(requests, 0);
  const channel = mock.channels.get("organizations.1.plan-access")!;
  channel.subscribed();
  channel.subscribed();
  await delay(0);
  assert.equal(requests, 1);
  channel.events.get(".plan-access.changed")!({});
  await delay(0);
  assert.equal(requests, 2);
  channel.unavailable();
  channel.subscribed();
  await delay(0);
  assert.equal(requests, 3);
});

test("plan-access habilita HTTP de inmediato sin Reverb o si falla el canal", async () => {
  const client = new QueryClient();
  const states: boolean[] = [];
  const start = (pending: Promise<PrivateConnection> | null) =>
    watchPlanAccess(client, ["plan-access"], 1, pending, connected => states.push(connected));
  start(null)();
  assert.deepEqual(states, [false]);
  const stop = start(Promise.reject(new Error("Sin conexión")));
  await delay(0);
  stop();
  assert.deepEqual(states, [false, false]);
});

test("plan-access limita la espera, recupera una conexión tardía e ignora el canal desmontado", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const mock = connection();
  const client = new QueryClient();
  const states: boolean[] = [];
  const start = () => watchPlanAccess(client, ["plan-access"], 1, Promise.resolve(mock.echo),
    connected => states.push(connected));
  start()();
  const stop = start();
  await Promise.resolve();
  t.mock.timers.tick(PRIVATE_SUBSCRIPTION_TIMEOUT_MS - 1);
  assert.deepEqual(states, []);
  t.mock.timers.tick(1);
  assert.deepEqual(states, [false]);
  const channel = mock.channels.get("organizations.1.plan-access")!;
  channel.subscribed();
  stop();
  channel.unavailable();
  t.mock.timers.tick(PRIVATE_SUBSCRIPTION_TIMEOUT_MS);
  assert.deepEqual(states, [false, true]);
});

test("comparte canal y eventos; retirar un consumidor no desconecta al otro", async () => {
  const mock = connection();
  const first = consumer();
  const second = consumer();
  const leaveFirst = subscribePrivateChannel(mock.echo, "clinics.2.appointments", first);
  const leaveSecond = subscribePrivateChannel(mock.echo, "clinics.2.appointments", second);
  const channel = mock.channels.get("clinics.2.appointments")!;
  channel.subscribed();
  await Promise.resolve();
  assert.equal(first.counts().connected, 1);
  assert.equal(second.counts().connected, 1);
  channel.events.get(".changed")!({ id: 1 });
  assert.deepEqual(first.received, [{ id: 1 }]);
  leaveFirst();
  await delay(5);
  channel.events.get(".changed")!({ id: 2 });
  assert.equal(first.received.length, 1);
  assert.equal(second.received.length, 2);
  assert.deepEqual(mock.counts(), { subscriptions: 1, leaves: 0 });
  leaveSecond();
  await delay(5);
  assert.deepEqual(mock.counts(), { subscriptions: 1, leaves: 1 });
  assert.equal(mock.changes.size, 0);
});

test("un remontaje inmediato reutiliza el canal; consumidores tardíos reciben su estado", async () => {
  const mock = connection();
  const leave = subscribePrivateChannel(mock.echo, "clinic", consumer());
  mock.channels.get("clinic")!.subscribed();
  leave();
  // Like the resolved getReverb().then(...) used by React effects.
  await Promise.resolve();
  const next = consumer();
  const release = subscribePrivateChannel(mock.echo, "clinic", next);
  await delay(5);
  assert.deepEqual(mock.counts(), { subscriptions: 1, leaves: 0 });
  assert.equal(next.counts().connected, 1);
  for (const notify of mock.changes) notify("disconnected");
  assert.equal(next.counts().unavailable, 1);
  mock.channels.get("clinic")!.subscribed();
  assert.equal(next.counts().connected, 2);
  release();
  await delay(5);
});

test("canales distintos conservan sus eventos y autorizaciones independientes", async () => {
  const mock = connection();
  const appointments = consumer();
  const payments = consumer();
  const releases = [
    subscribePrivateChannel(mock.echo, "appointments", appointments),
    subscribePrivateChannel(mock.echo, "payments", payments),
  ];
  mock.channels.get("payments")!.events.get(".changed")!("payment");
  assert.deepEqual(appointments.received, []);
  assert.deepEqual(payments.received, ["payment"]);
  assert.equal(mock.counts().subscriptions, 2);
  for (const release of releases) release();
  await delay(5);
});
