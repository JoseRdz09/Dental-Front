import { isCancelledError, type QueryClient } from "@tanstack/react-query";
import type { ApiAppointmentStats, AppointmentDetail } from "../services/appointmentService";
import { appointmentKeys } from "../queryKeys/appointmentKeys.ts";
import { upsertAppointmentInCache } from "./appointmentCache.ts";

type Snapshot = { appointment: AppointmentDetail; stats: ApiAppointmentStats };
type FetchSnapshot = (id: string, signal: AbortSignal) => Promise<Snapshot>;

/** Agrupa avisos de la misma cita mientras su petición está en curso. */
export function createAppointmentRealtimeSync(
  queryClient: QueryClient,
  clinicId: number,
  fetchSnapshot: FetchSnapshot,
) {
  const pending = new Map<string, { dirty: boolean; task: Promise<void> }>();
  let disposed = false;
  let sequence = 0;
  let appliedStatsSequence = 0;

  async function update(id: string, state: { dirty: boolean }) {
    do {
      state.dirty = false;
      const requestSequence = ++sequence;
      const snapshot = await queryClient.fetchQuery({
        queryKey: appointmentKeys.sync(clinicId, id),
        queryFn: ({ signal }) => fetchSnapshot(id, signal),
        staleTime: 0,
        gcTime: 0,
        retry: false,
      });
      if (disposed) return;
      if (state.dirty) continue;

      await Promise.all([
        queryClient.cancelQueries({ queryKey: appointmentKeys.clinic(clinicId), type: "active" }),
        queryClient.cancelQueries({ queryKey: appointmentKeys.detail(clinicId, id), type: "active" }),
        queryClient.cancelQueries({ queryKey: appointmentKeys.stats(clinicId), type: "active" }),
      ]);
      if (disposed) return;
      if (state.dirty) continue;

      upsertAppointmentInCache(queryClient, clinicId, snapshot.appointment);
      queryClient.setQueryData(appointmentKeys.detail(clinicId, id), snapshot.appointment);
      if (requestSequence >= appliedStatsSequence) {
        appliedStatsSequence = requestSequence;
        queryClient.setQueryData(appointmentKeys.stats(clinicId), snapshot.stats);
      }
      // Un listado sin datos todavía debe completarse; no puede reconstruirse con una sola cita.
      void queryClient.refetchQueries({
        queryKey: appointmentKeys.clinic(clinicId),
        type: "active",
        predicate: (query) => query.state.data === undefined,
      });
    } while (state.dirty && !disposed);
  }

  return {
    refresh(id: string): Promise<void> {
      if (disposed) return Promise.resolve();
      const existing = pending.get(id);
      if (existing) {
        existing.dirty = true;
        return existing.task;
      }
      const state = { dirty: false, task: Promise.resolve() };
      state.task = update(id, state).catch((error: unknown) => {
        if (!disposed && !isCancelledError(error)) throw error;
      }).finally(() => pending.delete(id));
      pending.set(id, state);
      return state.task;
    },
    dispose() {
      disposed = true;
      for (const id of pending.keys()) {
        void queryClient.cancelQueries({ queryKey: appointmentKeys.sync(clinicId, id) });
      }
    },
  };
}
