import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../../lib/realtime/reverb";

export const doctorAppointmentsKey = (doctorId?: number, clinicId?: number) =>
  ["doctor-appointments", doctorId, clinicId] as const;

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
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let disconnect: (() => void) | undefined;
    let subscribed = false;

    function markUnavailable() {
      if (controller.signal.aborted) return;
      setStatus("unavailable");
    }

    function refresh() {
      if (controller.signal.aborted || refreshTimer !== undefined) return;
      refreshTimer = setTimeout(async () => {
        refreshTimer = undefined;
        // Evita que una consulta anterior al aviso aplique datos desactualizados.
        await queryClient.cancelQueries({ queryKey, type: "active" });
        if (!controller.signal.aborted) void queryClient.invalidateQueries({ queryKey });
      }, 150);
    }

    setStatus("connecting");
    const initialTimeout = setTimeout(markUnavailable, 3_000);

    void pending.then((echo) => {
      if (controller.signal.aborted) return;

      const unbind = echo.connector.onConnectionChange((connection) => {
        if (connection !== "connected" && subscribed) markUnavailable();
      });

      disconnect = () => {
        unbind();
        echo.leave(channelName);
      };

      echo.private(channelName)
        .listen(".appointments.changed", refresh)
        .subscribed(() => {
          if (controller.signal.aborted) return;
          clearTimeout(initialTimeout);
          subscribed = true;
          setStatus("connected");
          refresh();
        })
        .error(() => {
          clearTimeout(initialTimeout);
          markUnavailable();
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
