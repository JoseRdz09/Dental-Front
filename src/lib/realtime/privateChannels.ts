export const PRIVATE_SUBSCRIPTION_TIMEOUT_MS = 1_800;

/** One Echo subscription per channel, shared until its last consumer leaves. */
export interface PrivateChannel {
  listen(event: string, callback: (payload: unknown) => void): unknown;
  subscribed(callback: () => void): unknown;
  error(callback: () => void): unknown;
}

export interface PrivateConnection {
  private(name: string): PrivateChannel;
  leave(name: string): void;
  connector: {
    onConnectionChange(callback: (state: string) => void): () => void;
  };
}

interface Consumer {
  event: string;
  onEvent: (payload: unknown) => void;
  onSubscribed: () => void;
  onUnavailable: () => void;
}

interface Entry {
  channel: PrivateChannel;
  consumers: Set<Consumer>;
  events: Set<string>;
  state: "connecting" | "connected" | "unavailable";
  revision: number;
  unbind: () => void;
}

const connections = new WeakMap<PrivateConnection, Map<string, Entry>>();

export function subscribePrivateChannel(
  echo: PrivateConnection,
  name: string,
  consumer: Consumer,
): () => void {
  let channels = connections.get(echo);
  if (!channels) {
    channels = new Map();
    connections.set(echo, channels);
  }
  let entry = channels.get(name);
  if (!entry) {
    const current: Entry = {
      channel: echo.private(name), consumers: new Set(), events: new Set(),
      state: "connecting", revision: 0, unbind: () => undefined,
    };
    entry = current;
    channels.set(name, current);
    const unavailable = () => {
      current.state = "unavailable";
      current.revision++;
      for (const listener of current.consumers) listener.onUnavailable();
    };
    current.unbind = echo.connector.onConnectionChange((state) => {
      if (state === "connecting" && current.state === "connecting") return;
      if (state !== "connected") unavailable();
    });
    current.channel.subscribed(() => {
      current.state = "connected";
      current.revision++;
      for (const listener of current.consumers) listener.onSubscribed();
    });
    current.channel.error(unavailable);
  }
  const shared = entry;
  shared.consumers.add(consumer);
  if (!shared.events.has(consumer.event)) {
    const eventName = consumer.event;
    shared.events.add(eventName);
    shared.channel.listen(eventName, (payload) => {
      for (const listener of shared.consumers) {
        if (listener.event === eventName) listener.onEvent(payload);
      }
    });
  }
  // Notify a late consumer after its caller has installed cleanup handlers.
  const revision = shared.revision;
  queueMicrotask(() => {
    if (!shared.consumers.has(consumer) || shared.revision !== revision) return;
    if (shared.state === "connected") consumer.onSubscribed();
    else if (shared.state === "unavailable") consumer.onUnavailable();
  });

  return () => {
    shared.consumers.delete(consumer);
    // React StrictMode can immediately acquire the same channel again.
    setTimeout(() => {
      if (shared.consumers.size || channels.get(name) !== shared) return;
      shared.unbind();
      echo.leave(name);
      channels.delete(name);
    }, 0);
  };
}
