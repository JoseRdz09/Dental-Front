import type { QueryClient } from "@tanstack/react-query";
import { PRIVATE_SUBSCRIPTION_TIMEOUT_MS, subscribePrivateChannel, type PrivateConnection } from "../../../../../lib/realtime/privateChannels.ts";
import { createRealtimeReadGate, recoverRealtimeQueries } from "../../../../../lib/realtime/queryRecovery.ts";

export type AppointmentsLiveStatus = "connecting" | "connected" | "unavailable";

export const doctorAppointmentsKey = (doctorId?: number, clinicId?: number) =>
  ["doctor-appointments", doctorId, clinicId] as const;

export const doctorAppointmentDetailsKey = (doctorId?: number, clinicId?: number) =>
  ["doctor-appointment-detail", doctorId, clinicId] as const;

export function doctorReadPolicy(status: AppointmentsLiveStatus, hasScope: boolean) {
  return {
    enabled: hasScope && status !== "connecting",
    staleTime: status === "connected" ? 5 * 60_000 : 0,
    gcTime: 30 * 60_000,
    refetchInterval: false,
    refetchOnReconnect: status === "unavailable",
  } as const;
}

export function watchDoctorAppointments(
  client: QueryClient,
  doctorId: number,
  clinicId: number,
  pending: Promise<PrivateConnection> | null,
  setStatus: (status: AppointmentsLiveStatus) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const keys = [doctorAppointmentsKey(doctorId, clinicId), doctorAppointmentDetailsKey(doctorId, clinicId)];
  const prepareRead = createRealtimeReadGate(client, keys, signal);
  let status: AppointmentsLiveStatus = "connecting";
  let leave: (() => void) | undefined;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  const timeout = setTimeout(() => transition("unavailable"), PRIVATE_SUBSCRIPTION_TIMEOUT_MS);

  function transition(next: "connected" | "unavailable") {
    if (signal.aborted || status === next) return;
    clearTimeout(timeout);
    status = next;
    // The initial subscription enables one read. Only recovery needs a new snapshot.
    if (next === "connected") {
      clearTimeout(refreshTimer);
      refreshTimer = undefined;
    }
    void prepareRead(next === "connected");
    setStatus(next);
  }

  function refresh() {
    if (signal.aborted || refreshTimer !== undefined) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = undefined;
      void recoverRealtimeQueries(client, keys, signal);
    }, 150);
  }

  if (!pending) transition("unavailable");
  else void pending.then((echo) => {
    if (signal.aborted) return;
    leave = subscribePrivateChannel(echo, `clinics.${clinicId}.doctors.${doctorId}.appointments`, {
      event: ".appointments.changed",
      onEvent: refresh,
      onSubscribed: () => transition("connected"),
      onUnavailable: () => transition("unavailable"),
    });
  }).catch(() => transition("unavailable"));

  return () => {
    controller.abort();
    clearTimeout(timeout);
    clearTimeout(refreshTimer);
    leave?.();
  };
}
