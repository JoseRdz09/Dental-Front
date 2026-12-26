import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../../lib/realtime/reverb";
import { PRIVATE_SUBSCRIPTION_TIMEOUT_MS, subscribePrivateChannel } from "../../../../../lib/realtime/privateChannels";
import { prepareRealtimeQueries } from "../../../../../lib/realtime/queryRecovery";

export const doctorAppointmentsKey = (doctorId?: number, clinicId?: number) =>
  ["doctor-appointments", doctorId, clinicId] as const;

export const doctorAppointmentDetailsKey = (doctorId?: number, clinicId?: number) =>
  ["doctor-appointment-detail", doctorId, clinicId] as const;

export type AppointmentsLiveStatus = "connecting" | "connected" | "unavailable";

export function useDoctorAppointmentUpdates(doctorId?: number, clinicId?: number): AppointmentsLiveStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AppointmentsLiveStatus>("connecting");

  useEffect(() => {
    const pending = doctorId && clinicId ? getReverb() : null;
    if (!pending || !doctorId || !clinicId) {
      setStatus("unavailable");
      return;
    }

    const controller = new AbortController();
    const channelName = `clinics.${clinicId}.doctors.${doctorId}.appointments`;
    const queryKey = doctorAppointmentsKey(doctorId, clinicId);
    const detailKey = doctorAppointmentDetailsKey(doctorId, clinicId);
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let disconnect: (() => void) | undefined;
    let readsEnabled = false;

    function enableReads() {
      if (readsEnabled) return;
      void prepareRealtimeQueries(queryClient, [queryKey, detailKey]);
      readsEnabled = true;
    }

    function markUnavailable() {
      if (controller.signal.aborted) return;
      enableReads();
      setStatus("unavailable");
    }

    function refresh() {
      if (controller.signal.aborted || refreshTimer !== undefined) return;
      refreshTimer = setTimeout(async () => {
        refreshTimer = undefined;
        // Evita que una consulta anterior al aviso aplique datos desactualizados.
        await Promise.all([
          queryClient.cancelQueries({ queryKey, type: "active" }),
          queryClient.cancelQueries({ queryKey: detailKey, type: "active" }),
        ]);
        if (!controller.signal.aborted) {
          void queryClient.invalidateQueries({ queryKey });
          void queryClient.invalidateQueries({ queryKey: detailKey });
        }
      }, 150);
    }

    setStatus("connecting");
    const initialTimeout = setTimeout(markUnavailable, PRIVATE_SUBSCRIPTION_TIMEOUT_MS);

    void pending.then((echo) => {
      if (controller.signal.aborted) return;

      disconnect = subscribePrivateChannel(echo, channelName, {
        event: ".appointments.changed",
        onEvent: refresh,
        onSubscribed: () => {
          if (controller.signal.aborted) return;
          clearTimeout(initialTimeout);
          const recovering = readsEnabled;
          enableReads();
          setStatus("connected");
          if (recovering) refresh();
        },
        onUnavailable: () => {
          clearTimeout(initialTimeout);
          markUnavailable();
        },
      });
    }).catch(() => {
      clearTimeout(initialTimeout);
      markUnavailable();
    });

    return () => {
      controller.abort();
      clearTimeout(initialTimeout);
      clearTimeout(refreshTimer);
      disconnect?.();
    };
  }, [clinicId, doctorId, queryClient]);

  return status;
}
