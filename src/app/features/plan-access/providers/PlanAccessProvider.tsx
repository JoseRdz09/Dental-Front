import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../lib/realtime/reverb";
import { watchPlanAccess } from "../queries/planAccessStream";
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

    return watchPlanAccess(queryClient, queryKey, organizationId, getReverb(), (connected) => {
      setStream({ scope, connected });
    });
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
