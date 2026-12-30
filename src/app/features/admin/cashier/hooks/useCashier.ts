import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { cashierSummaryStaleTime, nextCashierBoundary } from "../cache/cashierQueryPolicy";
import { cashierKeys } from "../queryKeys/cashierKeys";
import { getCashierBreakdown, getCashierSummary } from "../services/cashierApi";

export function useCashier(clinicId: number, date: string, enabled = true) {
  const query = useQuery({
    queryKey: cashierKeys.summary(clinicId, date),
    queryFn: ({ signal }) => getCashierSummary(clinicId, date, signal),
    staleTime: ({ state }) => cashierSummaryStaleTime(state.data, date),
    enabled,
    retry: false,
  });
  const lastRefresh = useRef<string>(null);
  const { data, dataUpdatedAt, fetchStatus, isSuccess, refetch } = query;
  const boundary = nextCashierBoundary(data, date);
  const boundaryId = boundary && `${clinicId}/${boundary.id}`;
  const boundaryAt = boundary && dataUpdatedAt + boundary.delay;

  useEffect(() => {
    if (!enabled || !isSuccess || fetchStatus !== "idle" || !boundaryId || boundaryAt === undefined
      || lastRefresh.current === boundaryId) return;

    const timer = setTimeout(() => {
      lastRefresh.current = boundaryId;
      void refetch({ cancelRefetch: false });
    }, Math.max(0, boundaryAt - Date.now()));

    return () => clearTimeout(timer);
  }, [enabled, isSuccess, fetchStatus, boundaryAt, boundaryId, refetch]);

  return query;
}

export function useCashierBreakdown(clinicId: number, date: string, operatorId: number, cutId?: number) {
  return useQuery({
    queryKey: cashierKeys.breakdown(clinicId, date, operatorId, cutId),
    queryFn: ({ signal }) => getCashierBreakdown(clinicId, date, operatorId, cutId, signal),
    staleTime: ({ state }) => state.data?.source === "snapshot" ? Infinity : 0,
    retry: false,
  });
}
