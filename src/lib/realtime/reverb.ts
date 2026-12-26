import type Echo from "laravel-echo";
import { api } from "../axios";

let connection: Promise<Echo<"reverb">> | undefined;
let authorization: AbortController | undefined;
let socketInterceptor: number | undefined;

export function getReverb() {
  const { VITE_REVERB_APP_KEY: key, VITE_REVERB_HOST: host, VITE_REVERB_PORT: port, VITE_REVERB_SCHEME: scheme } = import.meta.env;
  if (!key || !host) return null;
  if (connection) return connection;

  const controller = new AbortController();
  authorization = controller;
  const forceTLS = scheme !== "http";
  const pending = Promise.all([import("laravel-echo"), import("pusher-js")])
    .then(([{ default: EchoClient }, { default: Pusher }]) => new EchoClient({
      broadcaster: "reverb",
      Pusher,
      key,
      wsHost: host,
      wsPort: Number(port || 80),
      wssPort: Number(port || 443),
      forceTLS,
      enabledTransports: [forceTLS ? "wss" : "ws"],
      enableStats: false,
      withoutInterceptors: true,
      channelAuthorization: {
        customHandler: ({ socketId, channelName }, callback) => {
          api.post<{ auth: string }>("/api/broadcasting/auth", {
            socket_id: socketId,
            channel_name: channelName,
          }, { signal: controller.signal, timeout: 10_000 }).then(
            ({ data }) => data?.auth
              ? callback(null, data)
              : callback(new Error("La API no autorizó el canal privado."), null),
            (error: Error) => callback(error, null),
          );
        },
      },
    }))
    .then((echo) => {
      if (!controller.signal.aborted) {
        socketInterceptor = api.interceptors.request.use((config) => {
          const socketId = echo.socketId();
          if (socketId && config.method && !["get", "head", "options"].includes(config.method)) {
            config.headers.set("X-Socket-ID", socketId);
          }
          return config;
        });
      }
      return echo;
    })
    .catch((error: unknown) => {
      if (connection === pending) {
        connection = undefined;
        authorization = undefined;
      }
      throw error;
    });

  connection = pending;
  return pending;
}

export function disconnectReverb() {
  const existing = connection;
  connection = undefined;
  authorization?.abort();
  authorization = undefined;
  if (socketInterceptor !== undefined) {
    api.interceptors.request.eject(socketInterceptor);
    socketInterceptor = undefined;
  }
  void existing?.then((echo) => echo.disconnect()).catch(() => undefined);
}
