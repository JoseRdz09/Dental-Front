import type { QueryClient, QueryKey } from "@tanstack/react-query";
import {
  PRIVATE_SUBSCRIPTION_TIMEOUT_MS,
  subscribePrivateChannel,
  type PrivateConnection,
} from "../../../../lib/realtime/privateChannels.ts";
import { createRealtimeReadGate, recoverRealtimeQueries } from "../../../../lib/realtime/queryRecovery.ts";

export function watchPlanAccess(
  client: QueryClient,
  queryKey: QueryKey,
  organizationId: number,
  pending: Promise<PrivateConnection> | null,
  enableReads: (connected: boolean) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const keys = [queryKey];
  const prepareRead = createRealtimeReadGate(client, keys, signal);
  let connected: boolean | undefined;
  let leave: (() => void) | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function transition(next: boolean) {
    if (signal.aborted || next === connected) return;
    clearTimeout(timeout);
    connected = next;
    // La primera señal habilita una sola lectura. Tras una caída sí hay que
    // recuperar cambios que pudieron ocurrir sin el canal privado.
    void prepareRead(next);
    enableReads(next);
  }

  if (!pending) {
    transition(false);
  } else {
    timeout = setTimeout(() => transition(false), PRIVATE_SUBSCRIPTION_TIMEOUT_MS);
    void pending.then((echo) => {
      if (signal.aborted) return;
      leave = subscribePrivateChannel(echo, `organizations.${organizationId}.plan-access`, {
        event: ".plan-access.changed",
        onEvent: () => void recoverRealtimeQueries(client, keys, signal),
        onSubscribed: () => transition(true),
        onUnavailable: () => transition(false),
      });
    }).catch(() => transition(false));
  }

  return () => {
    controller.abort();
    clearTimeout(timeout);
    leave?.();
  };
}
