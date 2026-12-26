import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../../lib/realtime/reverb";
import { PRIVATE_SUBSCRIPTION_TIMEOUT_MS, subscribePrivateChannel } from "../../../../../lib/realtime/privateChannels";
import { prepareRealtimeQueries, recoverRealtimeQueries } from "../../../../../lib/realtime/queryRecovery";
import { patientAccountKeys } from "../../patients/queryKeys/patientAccountKeys";
import { getPatientAccount } from "../services/patientAccountService";
import { createPaymentRealtimeSync } from "../cache/paymentRealtime";

type LiveStatus = "connecting" | "connected" | "unavailable";
interface PaymentStream {
  clinicId: number | null;
  status: LiveStatus;
  subscribe: () => void;
}
const PaymentLiveContext = createContext<PaymentStream | null>(null);
export const usePaymentLiveStatus = () => useContext(PaymentLiveContext)?.status ?? "unavailable";

/** Start once on demand; keep observing changes while navigating the panel. */
export function usePaymentSubscription(clinicId: number | null, enabled = true): LiveStatus {
  const context = useContext(PaymentLiveContext);
  const subscribe = context?.subscribe;
  const scope = context?.clinicId;
  useEffect(() => {
    if (enabled && clinicId !== null && clinicId === scope) subscribe?.();
  }, [subscribe, clinicId, enabled, scope]);
  return context && enabled && clinicId !== null && clinicId === scope ? context.status : "unavailable";
}

/** Retain the clinic subscription after its first account, list or detail opens. */
export default function PaymentUpdatesProvider({ clinicId, children }: { clinicId: number | null; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(false);
  const [stream, setStream] = useState<{ clinicId: number; status: LiveStatus } | null>(null);
  const subscribe = useCallback(() => setEnabled(true), []);

  useEffect(() => {
    if (!enabled) return;
    const pending = clinicId === null ? null : getReverb();
    if (!pending || clinicId === null) {
      if (clinicId !== null) setStream({ clinicId, status: "unavailable" });
      return;
    }
    const controller = new AbortController();
    const channelName = `clinics.${clinicId}.payments`;
    const keys = [
      patientAccountKeys.accounts(clinicId),
      patientAccountKeys.receivables(clinicId),
      patientAccountKeys.sync(clinicId),
    ];
    let unsubscribe: (() => void) | undefined;
    let readsEnabled = false;
    const setStatus = (status: LiveStatus) => setStream({ clinicId, status });
    const sync = createPaymentRealtimeSync(queryClient, clinicId,
      (patientId, appointmentIds, signal) => getPatientAccount(clinicId, patientId, { signal, appointmentIds }));

    function unavailable() {
      if (controller.signal.aborted) return;
      enableReads();
      setStatus("unavailable");
    }
    function enableReads() {
      if (readsEnabled) return;
      void prepareRealtimeQueries(queryClient, keys);
      readsEnabled = true;
    }
    function refreshAll() {
      if (controller.signal.aborted) return;
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: patientAccountKeys.accounts(clinicId) }, { cancelRefetch: false }),
        queryClient.invalidateQueries({ queryKey: patientAccountKeys.receivables(clinicId) }, { cancelRefetch: false }),
      ]);
    }
    function refresh(event: { patient_id?: unknown; appointment_ids?: unknown; source?: unknown }) {
      if (controller.signal.aborted) return;
      if (typeof event?.patient_id !== "number" || !Number.isSafeInteger(event.patient_id) || event.patient_id <= 0 ||
        !Array.isArray(event.appointment_ids) || !event.appointment_ids.every((id) => Number.isSafeInteger(id) && id > 0)) {
        refreshAll();
        return;
      }
      void sync.refresh({ patient_id: event.patient_id, appointment_ids: event.appointment_ids,
        source: event.source === "appointment" ? "appointment" : "payment" }).catch(() => {
        unavailable();
        refreshAll();
      });
    }
    setStatus("connecting");
    const timeout = setTimeout(unavailable, PRIVATE_SUBSCRIPTION_TIMEOUT_MS);
    void pending.then((echo) => {
      if (controller.signal.aborted) return;
      unsubscribe = subscribePrivateChannel(echo, channelName, {
        event: ".payments.changed",
        onEvent: (event) => refresh(event as { patient_id?: unknown; appointment_ids?: unknown; source?: unknown }),
        onSubscribed: () => {
          if (controller.signal.aborted) return;
          clearTimeout(timeout);
          const recovering = readsEnabled;
          enableReads();
          setStatus("connected");
          if (recovering) void recoverRealtimeQueries(queryClient, keys, controller.signal);
        },
        onUnavailable: () => { clearTimeout(timeout); unavailable(); },
      });
    }).catch(() => { clearTimeout(timeout); unavailable(); });

    return () => {
      controller.abort();
      clearTimeout(timeout);
      sync.dispose();
      unsubscribe?.();
    };
  }, [clinicId, enabled, queryClient]);

  const status = clinicId === null ? "unavailable"
    : enabled && stream?.clinicId === clinicId ? stream.status : "connecting";
  const context = useMemo(() => ({ clinicId, status, subscribe }), [subscribe, clinicId, status]);
  return <PaymentLiveContext value={context}>{children}</PaymentLiveContext>;
}
