import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../lib/realtime/reverb";
import { useAuth } from "../../auth/hooks/useAuth";
import { PlanAccessContext } from "../context/PlanAccessContext";
import { getPlanAccess, planAccessKey } from "../queries/planAccessQuery";

const subscriptionTimeout = 1800;
const offlineRefreshAge = 60_000;
const maxTimerDelay = 2_147_483_647;

export function PlanAccessProvider({ children }: { children: ReactNode }) {
  const { role, activeOrganization, activeClinic, user } = useAuth();
  const userId = user?.id;
  const organizationId = role === "owner" ? activeOrganization?.id : activeClinic?.organization_id;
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
  });

  useEffect(() => {
    if (scope === null || organizationId === undefined) return;

    const channelScope = scope;
    const channelName = `organizations.${organizationId}.plan-access`;
    let disposed = false;
    let available = false;
    let leave: (() => void) | undefined;

    async function refresh() {
      await queryClient.cancelQueries({ queryKey, exact: true });
      if (!disposed) void queryClient.invalidateQueries({ queryKey, exact: true });
    }

    function readyToRead(isConnected: boolean) {
      if (disposed) return;
      if (!available) {
        available = true;
        // A cached organization may have changed while its channel was not being watched.
        void queryClient.invalidateQueries({ queryKey, exact: true });
      } else if (isConnected) {
        void refresh();
      }
      setStream({ scope: channelScope, connected: isConnected });
    }

    const pending = getReverb();
    if (!pending) {
      readyToRead(false);
      return;
    }

    const timeout = setTimeout(() => readyToRead(false), subscriptionTimeout);
    void pending.then((echo) => {
      if (disposed) return;
      const unsubscribeStatus = echo.connector.onConnectionChange((status) => {
        if (status !== "connected" && available) readyToRead(false);
      });

      leave = () => {
        unsubscribeStatus();
        echo.leave(channelName);
      };
      echo.private(channelName)
        .listen(".plan-access.changed", refresh)
        .subscribed(() => {
          clearTimeout(timeout);
          readyToRead(true);
        })
        .error(() => {
          clearTimeout(timeout);
          readyToRead(false);
        });
    }).catch(() => {
      clearTimeout(timeout);
      readyToRead(false);
    });

    return () => {
      disposed = true;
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
