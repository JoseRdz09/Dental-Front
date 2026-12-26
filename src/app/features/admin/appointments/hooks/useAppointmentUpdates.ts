import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../../lib/realtime/reverb";
import { PRIVATE_SUBSCRIPTION_TIMEOUT_MS, subscribePrivateChannel } from "../../../../../lib/realtime/privateChannels";
import { prepareRealtimeQueries, recoverRealtimeQueries } from "../../../../../lib/realtime/queryRecovery";
import { appointmentKeys } from "../queryKeys/appointmentKeys";
import { getAppointmentSnapshot } from "../services/appointmentService";
import { createAppointmentRealtimeSync } from "../cache/appointmentRealtime";

type LiveStatus = "connecting" | "connected" | "unavailable";

export function useAppointmentUpdates(clinicId: number | null): LiveStatus {
  const queryClient = useQueryClient();
  const [stream, setStream] = useState<{ clinicId: number; status: LiveStatus } | null>(null);

  useEffect(() => {
    const pending = clinicId === null ? null : getReverb();
    if (!pending || clinicId === null) {
      if (clinicId !== null) setStream({ clinicId, status: "unavailable" });
      return;
    }

    const controller = new AbortController();
    const channelName = `clinics.${clinicId}.appointments`;
    const keys = [
      appointmentKeys.clinic(clinicId),
      [...appointmentKeys.detailAll, clinicId],
      appointmentKeys.stats(clinicId),
      appointmentKeys.sync(clinicId),
    ];
    let unsubscribe: (() => void) | undefined;
    let readsEnabled = false;
    const setStatus = (status: LiveStatus) => setStream({ clinicId, status });
    const sync = createAppointmentRealtimeSync(queryClient, clinicId,
      (id, signal) => getAppointmentSnapshot(id, { signal }));

    function refreshAll() {
      if (controller.signal.aborted) return;
      void Promise.all(keys.map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false })));
    }

    function refresh(event: { appointment_id?: unknown }) {
      if (controller.signal.aborted) return;
      const hasCachedAppointments = keys.some((queryKey) =>
        queryClient.getQueryCache().findAll({ queryKey }).some((query) =>
          query.state.data !== undefined || query.getObserversCount() > 0));
      if (!hasCachedAppointments) return;
      if (typeof event?.appointment_id !== "number" || !Number.isSafeInteger(event.appointment_id) || event.appointment_id <= 0) {
        refreshAll();
        return;
      }
      void sync.refresh(String(event.appointment_id)).catch(() => {
        markUnavailable();
        refreshAll();
      });
    }

    function markUnavailable() {
      if (controller.signal.aborted) return;
      enableReads();
      setStatus("unavailable");
    }

    function enableReads() {
      if (readsEnabled) return;
      // Queries are disabled until subscription or timeout; invalidate without fetching.
      void prepareRealtimeQueries(queryClient, keys);
      readsEnabled = true;
    }

    setStatus("connecting");
    const initialTimeout = setTimeout(markUnavailable, PRIVATE_SUBSCRIPTION_TIMEOUT_MS);

    void pending.then((echo) => {
      if (controller.signal.aborted) return;

      unsubscribe = subscribePrivateChannel(echo, channelName, {
        event: ".appointments.changed",
        onEvent: (event) => refresh(event as { appointment_id?: unknown }),
        onSubscribed: () => {
          if (controller.signal.aborted) return;
          clearTimeout(initialTimeout);
          const recovering = readsEnabled;
          enableReads();
          setStatus("connected");
          if (recovering) void recoverRealtimeQueries(queryClient, keys, controller.signal);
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
      sync.dispose();
      unsubscribe?.();
    };
  }, [clinicId, queryClient]);

  return clinicId === null ? "unavailable"
    : stream?.clinicId === clinicId ? stream.status : "connecting";
}
