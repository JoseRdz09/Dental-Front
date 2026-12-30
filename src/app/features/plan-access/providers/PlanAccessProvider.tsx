import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../lib/realtime/reverb";
import { PRIVATE_SUBSCRIPTION_TIMEOUT_MS, subscribePrivateChannel } from "../../../../lib/realtime/privateChannels";
import { createRealtimeReadGate } from "../../../../lib/realtime/queryRecovery";
import { useAuth } from "../../auth/hooks/useAuth";
import { PlanAccessContext } from "../context/PlanAccessContext";
import { getPlanAccess, planAccessKey } from "../queries/planAccessQuery";

const offlineRefreshAge = 60_000;
const maxTimerDelay = 2_147_483_647;

export function PlanAccessProvider({ children }: { children: ReactNode }) {
  const { role, planOrganizationId: organizationId, setClinicPlanAccess, user } = useAuth();
  const userId = user?.id;
  const scope = userId && role && organizationId ? `${userId}:${role}:${organizationId}` : null;
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => [...planAccessKey, userId, role, organizationId] as const, [userId, role, organizationId]);
  const [stream, setStream] = useState<{ scope: string; connected: boolean } | null>(null);
  const ready = scope !== null && stream?.scope === scope;
  const connected = ready && stream.connected;
  const access = useQuery({
    queryKey,
    enabled: ready,
    queryFn: ({ signal }) => {
      if (organizationId === undefined) throw new Error("Selecciona una organización.");
      return getPlanAccess(organizationId, signal);
    },
    staleTime: Infinity,
    refetchOnWindowFocus: (query) =>
      ready && !connected && Date.now() - query.state.dataUpdatedAt >= offlineRefreshAge ? "always" : false,
    refetchOnReconnect: false,
    refetchInterval: ready && !connected ? offlineRefreshAge : false,
  });
  const limitsByScope = useRef(new Map<string, string>());
  const clinicIds = access.data?.clinic_ids;
  const adminSuspendedIds = access.data?.admin_suspended_clinic_ids;
  useEffect(() => {
    if (scope === null || organizationId === undefined || clinicIds === undefined) return;
    setClinicPlanAccess(organizationId, clinicIds, adminSuspendedIds ?? []);
    const current = JSON.stringify([clinicIds, adminSuspendedIds ?? []]);
    const previous = limitsByScope.current.get(scope);
    limitsByScope.current.set(scope, current);
    if (previous === undefined || previous === current) return;

    void queryClient.invalidateQueries({
      predicate: ({ queryKey: [name] }) =>
        typeof name === "string" && ["my-clinics", "clinic-team", "dashboard-owner"].includes(name),
    });
  }, [adminSuspendedIds, clinicIds, organizationId, queryClient, scope, setClinicPlanAccess]);

  useEffect(() => {
    setStream(null);
    if (scope === null || organizationId === undefined) return;

    const channelName = `organizations.${organizationId}.plan-access`;
    const controller = new AbortController();
    const prepareRead = createRealtimeReadGate(queryClient, [queryKey], controller.signal);
    let leave: (() => void) | undefined;

    async function refresh() {
      await queryClient.cancelQueries({ queryKey, exact: true });
      if (!controller.signal.aborted) void queryClient.invalidateQueries({ queryKey, exact: true });
    }

    const setConnected = (connected: boolean) => {
      if (controller.signal.aborted) return;
      void prepareRead(connected);
      setStream({ scope, connected });
    };

    const pending = getReverb();
    if (!pending) {
      setConnected(false);
      return;
    }

    const timeout = setTimeout(() => setConnected(false), PRIVATE_SUBSCRIPTION_TIMEOUT_MS);
    void pending.then((echo) => {
      if (controller.signal.aborted) return;
      leave = subscribePrivateChannel(echo, channelName, {
        event: ".plan-access.changed",
        onEvent: refresh,
        onSubscribed: () => {
          clearTimeout(timeout);
          setConnected(true);
        },
        onUnavailable: () => {
          clearTimeout(timeout);
          setConnected(false);
        },
      });
    }).catch(() => {
      clearTimeout(timeout);
      setConnected(false);
    });

    return () => {
      controller.abort();
      clearTimeout(timeout);
      leave?.();
    };
  }, [organizationId, queryClient, queryKey, scope]);

  const delay = access.data?.next_check_in_ms;
  const fetchedAt = access.dataUpdatedAt;
  useEffect(() => {
    if (!ready || delay == null) return;
    const deadline = fetchedAt + delay;
    let timer: ReturnType<typeof setTimeout>;
    function scheduleCheck() {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        void queryClient.invalidateQueries({ queryKey, exact: true });
        return;
      }
      timer = setTimeout(scheduleCheck, Math.min(remaining, maxTimerDelay));
    }
    scheduleCheck();
    return () => clearTimeout(timer);
  }, [delay, fetchedAt, queryClient, queryKey, ready]);

  return <PlanAccessContext.Provider value={access}>{children}</PlanAccessContext.Provider>;
}
