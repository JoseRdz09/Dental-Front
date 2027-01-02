import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate, setTimeout as delay } from "node:timers/promises";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import type { PrivateConnection } from "../src/lib/realtime/privateChannels.ts";
import {
  doctorAppointmentsKey, doctorAppointmentDetailsKey, doctorReadPolicy, watchDoctorAppointments,
  type AppointmentsLiveStatus,
} from "../src/app/features/doctor/appointments/hooks/doctorAppointmentStream.ts";

function fixture() {
  const client = new QueryClient();
  const key = [...doctorAppointmentsKey(7, 11), "week"];
  let reads = 0;
  let subscriptions = 0;
  let subscribed = () => {};
  let disconnected = () => {};
  let change = () => {};
  const echo: PrivateConnection = {
    private(name) {
      assert.equal(name, "clinics.11.doctors.7.appointments");
      subscriptions++;
      return {
        listen(event, fn) {
          assert.equal(event, ".appointments.changed");
          change = () => fn({});
        },
        subscribed(fn) { subscribed = fn; },
        error(fn) { disconnected = fn; },
      };
    },
    connector: { onConnectionChange: () => () => {} },
    leave() {},
  };
  let status: AppointmentsLiveStatus = "connecting";
  const options = () => ({
    queryKey: key, queryFn: async () => ++reads, ...doctorReadPolicy(status, true),
  });
  const observer = new QueryObserver(client, options());
  const stop = watchDoctorAppointments(client, 7, 11, Promise.resolve(echo), (next) => {
    status = next;
    observer.setOptions(options());
  });
  return {
    client, key, stop, enter: () => observer.subscribe(() => {}),
    connect: () => subscribed(), disconnect: () => disconnected(), notify: () => change(),
    counts: () => ({ subscriptions, reads }),
    cleanup() { stop(); observer.destroy(); client.clear(); },
  };
}

test("Mis citas espera la autorización y conserva una sola lectura al volver seis veces", async (t) => {
  const f = fixture();
  t.after(f.cleanup);
  let leave = f.enter();
  await setImmediate();
  assert.equal(f.counts().reads, 0);
  f.connect();
  f.connect();
  await delay(180);
  assert.equal(doctorReadPolicy("connected", true).refetchInterval, false);
  assert.equal(doctorReadPolicy("connected", false).enabled, false);
  f.client.setQueryData(f.key, 1, { updatedAt: Date.now() - 90_000 });
  for (let i = 0; i < 6; i++) {
    leave();
    leave = f.enter();
    await setImmediate();
  }
  assert.deepEqual(f.counts(), { subscriptions: 1, reads: 1 });
});

test("un aviso fuera de la agenda actualiza solo al volver y respeta médico y clínica", async (t) => {
  const f = fixture();
  t.after(f.cleanup);
  const leave = f.enter();
  await setImmediate();
  f.connect();
  await setImmediate();
  leave();
  const other = [doctorAppointmentsKey(7, 12), doctorAppointmentsKey(8, 11)];
  const detail = doctorAppointmentDetailsKey(7, 11);
  for (const key of [...other, detail]) f.client.setQueryData(key, 1);
  f.notify();
  f.notify();
  await delay(180);
  assert.equal(f.counts().reads, 1);
  assert.equal(f.client.getQueryState(detail)?.isInvalidated, true);
  for (const key of other) assert.equal(f.client.getQueryState(key)?.isInvalidated, false);
  f.enter();
  await setImmediate();
  assert.equal(f.counts().reads, 2);
  f.notify();
  f.notify();
  await delay(180);
  assert.equal(f.counts().reads, 3);
});

test("una desconexión permite lectura manual y la reconexión recupera una sola vez", async (t) => {
  const f = fixture();
  t.after(f.cleanup);
  f.enter();
  await setImmediate();
  f.disconnect();
  await setImmediate();
  assert.equal(doctorReadPolicy("unavailable", true).refetchInterval, false);
  assert.equal(f.counts().reads, 1);
  f.connect();
  await setImmediate();
  assert.equal(f.counts().reads, 2);
  f.notify();
  f.stop();
  await delay(180);
  assert.equal(f.counts().reads, 2);
});
