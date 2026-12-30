import { isCancelledError, type QueryClient } from "@tanstack/react-query";
import type { PatientAccount } from "../services/patientAccountService";
import type { CalendarAppointment } from "../../appointments/services/appointmentService";
import { patientAccountKeys } from "../../patients/queryKeys/patientAccountKeys.ts";
import { appointmentKeys } from "../../appointments/queryKeys/appointmentKeys.ts";
import { applyPatientAccount } from "./paymentCache.ts";

type Change = { patient_id: number; appointment_ids: number[]; source?: "appointment" | "payment" };
type FetchAccount = (patientId: number, ids: number[], signal: AbortSignal) => Promise<PatientAccount>;

export function createPaymentRealtimeSync(queryClient: QueryClient, clinicId: number, fetchAccount: FetchAccount) {
  const pending = new Map<number, { ids: Set<number>; dirty: boolean; refreshAppointments: boolean; task: Promise<void> }>();
  let disposed = false;
  let receivablesDirty = false;
  let receivablesTask: Promise<void> | undefined;

  function refreshReceivables(): Promise<void> {
    receivablesDirty = true;
    if (receivablesTask) return receivablesTask;
    receivablesTask = Promise.resolve().then(async () => {
      if (disposed) return;
      do {
        receivablesDirty = false;
        await queryClient.invalidateQueries({ queryKey: patientAccountKeys.receivables(clinicId) });
      } while (receivablesDirty && !disposed);
    }).finally(() => { receivablesTask = undefined; });
    return receivablesTask;
  }

  async function update(patientId: number, state: { ids: Set<number>; dirty: boolean; refreshAppointments: boolean }) {
    do {
      state.dirty = false;
      const queryKey = patientAccountKeys.account(clinicId, patientId);
      const activeAccount = queryClient.getQueryCache().find({ queryKey, exact: true })?.isActive();
      const balanceIds = new Set<number>();
      if (state.refreshAppointments) {
        for (const [, list] of queryClient.getQueriesData<CalendarAppointment[]>({ queryKey: appointmentKeys.clinic(clinicId) })) {
          for (const item of list ?? []) {
            if (item.patientId === patientId && state.ids.has(Number(item.id))) balanceIds.add(Number(item.id));
          }
        }
        for (const id of state.ids) {
          if (queryClient.getQueryData(appointmentKeys.detail(clinicId, String(id))) !== undefined) balanceIds.add(id);
        }
      }
      await queryClient.invalidateQueries({ queryKey, refetchType: "none" });
      if (disposed) return;
      if (!activeAccount && balanceIds.size === 0) return;
      const account = await queryClient.fetchQuery({
        queryKey: patientAccountKeys.sync(clinicId, patientId),
        queryFn: ({ signal }) => fetchAccount(patientId, [...balanceIds], signal),
        staleTime: 0, gcTime: 0, retry: false,
      });
      if (disposed) return;
      if (state.dirty) continue;
      await applyPatientAccount(queryClient, clinicId, account, () => !disposed && !state.dirty);
    } while (state.dirty && !disposed);
  }

  return {
    refresh(change: Change): Promise<void> {
      if (disposed) return Promise.resolve();
      let state = pending.get(change.patient_id);
      if (state) {
        change.appointment_ids.forEach((id) => state!.ids.add(id));
        state.dirty = true;
        state.refreshAppointments ||= change.source !== "appointment";
      } else {
        state = { ids: new Set(change.appointment_ids), dirty: false, refreshAppointments: change.source !== "appointment", task: Promise.resolve() };
        const current = state;
        current.task = update(change.patient_id, current).catch((error: unknown) => {
          if (!disposed && !isCancelledError(error)) throw error;
        }).finally(() => pending.delete(change.patient_id));
        pending.set(change.patient_id, current);
      }
      return Promise.all([state.task, refreshReceivables()]).then(() => undefined);
    },
    dispose() {
      disposed = true;
      for (const patientId of pending.keys()) {
        void queryClient.cancelQueries({ queryKey: patientAccountKeys.sync(clinicId, patientId) });
      }
    },
  };
}
