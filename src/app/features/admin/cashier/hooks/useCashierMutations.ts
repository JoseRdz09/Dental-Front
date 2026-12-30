import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { appointmentKeys } from "../../appointments/queryKeys/appointmentKeys";
import { cashierKeys } from "../queryKeys/cashierKeys";
import { closeCashier, correctCashierCount, openCashierShift, saveCashierShiftSchedule } from "../services/cashierApi";
import type { CashierShiftSchedule, CloseCashierPayload, CorrectCashierCountPayload, OpenCashierShiftPayload } from "../types/cashier";

type CashierOperation =
  | { action: "open"; payload: OpenCashierShiftPayload }
  | { action: "close"; payload: CloseCashierPayload }
  | { action: "correct"; cutId: number; payload: CorrectCashierCountPayload };

export function useCashierOperation(clinicId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (operation: CashierOperation) => {
      switch (operation.action) {
        case "open": return openCashierShift(clinicId, operation.payload);
        case "close": return closeCashier(clinicId, operation.payload);
        case "correct": return correctCashierCount(clinicId, operation.cutId, operation.payload);
      }
    },
    retry: false,
    networkMode: "always",
    gcTime: 0,
    onSettled: (_data, error, operation) => {
      if (error && (!isAxiosError(error) || error.response?.status !== 409)) return;

      const updates = [queryClient.invalidateQueries({ queryKey: cashierKeys.summaries(clinicId) })];
      if (operation.action !== "correct") {
        updates.push(queryClient.invalidateQueries({ queryKey: appointmentKeys.stats(clinicId) }));
      }
      if (operation.action === "close") {
        const { business_date, operator_id } = operation.payload;
        updates.push(queryClient.invalidateQueries({ queryKey: cashierKeys.breakdown(clinicId, business_date, operator_id) }));
      }
      return Promise.all(updates);
    },
  });
}

export function useSaveCashierSchedule(clinicId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ values, scheduleId }: { values: Omit<CashierShiftSchedule, "id">; scheduleId?: number }) =>
      saveCashierShiftSchedule(clinicId, values, scheduleId),
    retry: false,
    networkMode: "always",
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: cashierKeys.summaries(clinicId) }),
      queryClient.invalidateQueries({ queryKey: appointmentKeys.stats(clinicId) }),
    ]),
  });
}
