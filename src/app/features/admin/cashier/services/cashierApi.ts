import { isAxiosError } from "axios";
import { api } from "../../../../../lib/axios";
import type { ApiErrorResponse } from "../../../../../types/auth";
import type { CashierPaymentBreakdown, CashierShiftSchedule, CashierSummary, CloseCashierPayload, CorrectCashierCountPayload, OpenCashierShiftPayload } from "../types/cashier";

export async function getCashierSummary(clinicId: number, date: string, signal: AbortSignal) {
  const response = await api.get<{ data: CashierSummary }>(`/api/clinics/${clinicId}/cashier`, {
    params: date ? { business_date: date } : undefined,
    signal,
  });

  return response.data.data;
}

export async function openCashierShift(clinicId: number, payload: OpenCashierShiftPayload) {
  await api.post(`/api/clinics/${clinicId}/cashier/shifts`, payload);
}

export async function saveCashierShiftSchedule(clinicId: number, values: Omit<CashierShiftSchedule, "id">, scheduleId?: number) {
  const path = `/api/clinics/${clinicId}/cashier/shift-schedules`;
  if (scheduleId !== undefined) {
    await api.patch(`${path}/${scheduleId}`, values);
  } else {
    await api.post(path, values);
  }
}

export async function getCashierBreakdown(clinicId: number, date: string, operatorId: number, cutId: number | undefined, signal: AbortSignal) {
  const response = await api.get<{ data: CashierPaymentBreakdown }>(`/api/clinics/${clinicId}/cashier/breakdown`, {
    params: { business_date: date, operator_id: operatorId, cut_id: cutId },
    signal,
  });

  return response.data.data;
}

export async function closeCashier(clinicId: number, payload: CloseCashierPayload) {
  await api.post(`/api/clinics/${clinicId}/cashier/cuts`, payload);
}

export async function correctCashierCount(clinicId: number, cutId: number, payload: CorrectCashierCountPayload) {
  await api.post(`/api/clinics/${clinicId}/cashier/cuts/${cutId}/count-corrections`, payload);
}

export function cashierError(error: unknown, fallback: string) {
  if (!isAxiosError<ApiErrorResponse>(error)) return fallback;
  const { data, status } = error.response ?? {};
  if (status === 429) return "Demasiados intentos. Espera antes de volver a intentar.";

  return Object.values(data?.errors ?? {}).flat()[0]
    ?? (status && status < 500 ? data?.message : undefined)
    ?? fallback;
}

export function isCashierShiftError(error: unknown) {
  return isAxiosError<ApiErrorResponse>(error) && !!error.response?.data.errors?.cashier_shift;
}
