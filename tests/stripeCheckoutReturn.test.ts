import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { checkoutReturnStaleTime, checkoutReturnVerification, refreshInactiveCheckoutAccess } from "../src/app/features/settings/queries/checkoutReturnVerification.ts";
import { stripePlanChangesQuery } from "../src/app/features/settings/queries/stripePlanChangesQuery.ts";
import { subscriptionSettingsKeys, subscriptionSettingsQuery } from "../src/app/features/settings/queries/subscriptionSettingsQuery.ts";
import type { SubscriptionBilling, SubscriptionVerificationStatus } from "../src/app/features/settings/types/subscriptionBilling.ts";

function billing(status: "checkout" | "managed"): SubscriptionBilling {
  return { enabled: true, status, offers: [], pending: null, can_manage: status === "managed", can_verify: true };
}

test("la navegación habitual y una lectura local pendiente no consultan Stripe", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  let verificationCalls = 0;
  const verify = async (): Promise<SubscriptionVerificationStatus> => {
    verificationCalls++;
    return "pending";
  };
  const noRefresh = async () => {};
  const options = checkoutReturnVerification(1, "return", undefined, verify, noRefresh, false);
  const observer = new QueryObserver(client, options);
  t.after(observer.subscribe(() => {}));
  observer.setOptions(checkoutReturnVerification(1, "return", billing("checkout"), verify, noRefresh, false));
  await Promise.resolve();
  assert.equal(verificationCalls, 0);
  assert.equal(observer.getCurrentResult().fetchStatus, "idle");
});

test("un retorno con la suscripción ya sincronizada actualiza acceso sin consultar Stripe", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  let accessRefreshes = 0;
  const options = checkoutReturnVerification(1, "return", billing("managed"),
    async () => assert.fail("Stripe no es necesario si Dental ya procesó el Checkout"),
    async () => { accessRefreshes++; }, true);

  assert.equal(await client.fetchQuery(options), "up_to_date");
  assert.equal(await client.fetchQuery(options), "up_to_date");
  assert.equal(accessRefreshes, 1);
});

test("montajes simultáneos y repetidos comparten una única verificación por retorno", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  let verificationCalls = 0;
  let complete!: (value: SubscriptionVerificationStatus) => void;
  const response = new Promise<SubscriptionVerificationStatus>((resolve) => { complete = resolve; });
  const options = checkoutReturnVerification(1, "return", billing("checkout"), () => {
    verificationCalls++;
    return response;
  }, async () => {}, true);
  const first = client.fetchQuery(options);
  const second = client.fetchQuery(options);
  complete("synchronized");

  assert.deepEqual(await Promise.all([first, second]), ["synchronized", "synchronized"]);
  assert.equal(await client.fetchQuery(options), "synchronized");
  assert.equal(verificationCalls, 1);
});

test("un error automático se muestra sin repetir la verificación en el mismo retorno", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  let verificationCalls = 0;
  const options = checkoutReturnVerification(1, "return", billing("checkout"), async () => {
    verificationCalls++;
    throw new Error("Stripe no disponible");
  }, async () => {}, true);

  assert.equal(await client.fetchQuery(options), "error");
  assert.equal(await client.fetchQuery(options), "error");
  assert.equal(verificationCalls, 1);
});

test("un retorno conciliado reutiliza el acceso activo y vuelve a leer solo el acceso inactivo", async (t) => {
  const client = new QueryClient();
  t.after(() => client.clear());
  const queryKey = ["plan-access", 10, "owner", 1];
  client.setQueryData(queryKey, { subscription_active: true });
  let reads = 0;
  const observer = new QueryObserver(client, {
    queryKey, staleTime: Infinity,
    queryFn: async () => {
      reads++;
      return { subscription_active: true };
    },
  });
  t.after(observer.subscribe(() => {}));
  const filters = { queryKey: ["plan-access"], predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey[3] === 1 };

  await refreshInactiveCheckoutAccess(client, filters);
  assert.equal(reads, 0);
  client.setQueryData(queryKey, { subscription_active: false });
  await refreshInactiveCheckoutAccess(client, filters);
  assert.equal(reads, 1);
  await refreshInactiveCheckoutAccess(client, filters);
  assert.equal(reads, 1);
});

test("el panel desbloqueado reutiliza la lectura local del retorno al remontarse", async (t) => {
  const client = new QueryClient();
  let reads = 0;
  const options = subscriptionSettingsQuery(subscriptionSettingsKeys.billing(1), true, true, async () => {
    reads++;
    return billing("managed");
  });
  assert.equal(options.staleTime, checkoutReturnStaleTime);
  await client.fetchQuery(options);
  const observer = new QueryObserver(client, options);
  const unsubscribe = observer.subscribe(() => {});
  t.after(() => { unsubscribe(); client.clear(); });

  assert.equal(observer.getCurrentResult().fetchStatus, "idle");
  assert.equal(reads, 1);
});

for (const [resource, makeKey] of Object.entries(subscriptionSettingsKeys)) {
  test(`la pestaña reutiliza ${resource} al volver y actualiza si cambió mientras estaba oculta`, async (t) => {
    const client = new QueryClient();
    const key = makeKey(1);
    let reads = 0;
    const load = async () => ++reads;
    const hidden = subscriptionSettingsQuery(key, false, false, load);
    const visible = subscriptionSettingsQuery(key, true, false, load);
    const observer = new QueryObserver(client, hidden);
    const unsubscribe = observer.subscribe(() => {});
    t.after(() => { unsubscribe(); client.clear(); });
    assert.equal(reads, 0);

    observer.setOptions(visible);
    await client.fetchQuery(visible);
    observer.setOptions(hidden);
    observer.setOptions(visible);
    assert.equal(observer.getCurrentResult().fetchStatus, "idle");
    assert.equal(reads, 1);

    observer.setOptions(hidden);
    await client.invalidateQueries({ queryKey: key, exact: true });
    assert.equal(reads, 1);
    observer.setOptions(visible);
    await client.fetchQuery(visible);
    assert.equal(reads, 2);
  });
}

test("el historial se carga bajo demanda e invalida únicamente las páginas de la organización afectada", async (t) => {
  const client = new QueryClient();
  const key = subscriptionSettingsKeys.movements;
  let reads = 0;
  const options = (id: number, page: number, open: boolean) =>
    subscriptionSettingsQuery(key(id, page), open, false, async () => ++reads);
  const observer = new QueryObserver(client, options(1, 1, false));
  const unsubscribe = observer.subscribe(() => {});
  t.after(() => { unsubscribe(); client.clear(); });
  assert.equal(reads, 0);
  observer.setOptions(options(1, 1, true));
  await client.fetchQuery(options(1, 1, true));
  assert.equal(reads, 1);
  await client.fetchQuery(options(1, 2, true));
  await client.fetchQuery(options(2, 1, true));
  observer.setOptions(options(1, 1, false));
  await client.invalidateQueries({ queryKey: key(1) });
  assert.equal(reads, 3);
  assert.equal(client.getQueryState(key(1, 2))?.isInvalidated, true);
  assert.equal(client.getQueryState(key(2, 1))?.isInvalidated, false);
  observer.setOptions(options(1, 1, true));
  await client.fetchQuery(options(1, 1, true));
  assert.equal(reads, 4);
  await client.invalidateQueries({ queryKey: key(1) });
  assert.equal(reads, 5);
});

test("el catálogo se carga al abrir el selector y se reutiliza al volver a abrirlo mientras está vigente", async (t) => {
  const client = new QueryClient();
  let reads = 0;
  const load = async () => { reads++; return billing("managed"); };
  const observer = new QueryObserver(client, stripePlanChangesQuery(1, false, load));
  const unsubscribe = observer.subscribe(() => {});
  t.after(() => { unsubscribe(); client.clear(); });
  assert.equal(reads, 0);

  observer.setOptions(stripePlanChangesQuery(1, true, load));
  await client.fetchQuery(stripePlanChangesQuery(1, true, load));
  assert.equal(reads, 1);

  observer.setOptions(stripePlanChangesQuery(1, false, load));
  assert.equal(observer.getCurrentResult().fetchStatus, "idle");
  observer.setOptions(stripePlanChangesQuery(1, true, load));
  assert.equal(observer.getCurrentResult().fetchStatus, "idle");
  assert.equal(reads, 1);
});

test("invalidar el catálogo deja actualizada su próxima apertura sin consultarlo mientras el selector está cerrado", async (t) => {
  const client = new QueryClient();
  let reads = 0;
  const load = async () => { reads++; return billing("managed"); };
  const openOptions = stripePlanChangesQuery(1, true, load);
  const closedOptions = stripePlanChangesQuery(1, false, load);
  await client.fetchQuery(openOptions);

  const observer = new QueryObserver(client, closedOptions);
  const unsubscribe = observer.subscribe(() => {});
  t.after(() => { unsubscribe(); client.clear(); });
  await client.invalidateQueries({ queryKey: openOptions.queryKey, exact: true, refetchType: "none" });
  assert.equal(reads, 1);

  observer.setOptions(openOptions);
  await client.fetchQuery(openOptions);
  assert.equal(reads, 2);
});

test("el catálogo se actualiza al abrir el selector después de vencer la caché", async (t) => {
  const client = new QueryClient();
  let reads = 0;
  const load = async () => { reads++; return billing("managed"); };
  const openOptions = stripePlanChangesQuery(1, true, load);
  client.setQueryData(openOptions.queryKey, billing("managed"), { updatedAt: Date.now() - 61_000 });

  const observer = new QueryObserver(client, openOptions);
  const unsubscribe = observer.subscribe(() => {});
  t.after(() => { unsubscribe(); client.clear(); });
  await client.fetchQuery(openOptions);

  assert.equal(reads, 1);
});
