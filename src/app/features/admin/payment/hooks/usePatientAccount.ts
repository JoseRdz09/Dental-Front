
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isAxiosError } from "axios";
import { applyPatientAccount } from "../cache/paymentCache";
import { usePaymentSubscription } from "./PaymentUpdatesProvider";
import { paymentQueryPolicy, PAYMENT_POLL_INTERVAL, PAYMENT_SEARCH_DELAY } from "../cache/paymentQueryPolicy";
import { useDebouncedValue } from "../../appointments/hooks/useDebouncedValue";

import {
  cancelPatientPayment,
  createPatientPayment,
  getPatientAccount,
  getReceivables,
  type CreatePatientPaymentInput,
  type PatientAccount,
} from "../services/patientAccountService";

import { patientAccountKeys } from "../../patients/queryKeys/patientAccountKeys";

function canRefresh(error: unknown) {
  return !isAxiosError(error) || ![401, 403, 419].includes(error.response?.status ?? 0);
}

/** Adeudo y desglose por cita de un paciente. */
export function usePatientAccount(
  clinicId: number | null,
  patientId: number | null,
) {
  const liveStatus = usePaymentSubscription(clinicId, patientId !== null);
  return useQuery({
    queryKey: patientAccountKeys.account(clinicId, patientId),

    queryFn: ({ signal }) =>
      getPatientAccount(
        clinicId as number,
        patientId as number,
        { signal },
      ),

    enabled: clinicId !== null && patientId !== null && liveStatus !== "connecting",
    ...paymentQueryPolicy(liveStatus === "connected"),
    refetchInterval: (query) => liveStatus === "unavailable" && canRefresh(query.state.error) ? PAYMENT_POLL_INTERVAL : false,
    retry: (count, error) => count < 1 && canRefresh(error),
  });
}

/**
 * Abonos y cancelaciones.
 * Reutiliza los saldos de la respuesta y actualiza los adeudos visibles.
 */
export function usePatientPaymentActions(
  clinicId: number,
  patientId: number,
) {
  const queryClient = useQueryClient();

  const onSuccess = async (account: PatientAccount) => {
    await queryClient.cancelQueries({ queryKey: patientAccountKeys.sync(clinicId, patientId) });
    await applyPatientAccount(queryClient, clinicId, account);
    void queryClient.invalidateQueries({ queryKey: patientAccountKeys.receivables(clinicId) });
  };

  const pay = useMutation<
    PatientAccount,
    Error,
    CreatePatientPaymentInput
  >({
    mutationFn: (input) =>
      createPatientPayment(clinicId, patientId, input),

    onSuccess,
  });

  const cancel = useMutation<
    PatientAccount,
    Error,
    { paymentId: number; reason: string }
  >({
    mutationFn: ({ paymentId, reason }) =>
      cancelPatientPayment(clinicId, patientId, paymentId, reason),

    onSuccess,
  });

  return { pay, cancel };
}

export type ReceivablesSortBy = "oldest" | "amount" | "name";

export type ReceivablesParams = {
  page: number;
  perPage?: number;
  search: string;
  sortBy: ReceivablesSortBy;
};

/** Lista paginada de pacientes con adeudos de una clínica. */
export function useReceivables(
  clinicId: number | null,
  params: ReceivablesParams,
) {
  const liveStatus = usePaymentSubscription(clinicId);
  const search = useDebouncedValue(params.search.trim(), PAYMENT_SEARCH_DELAY);
  const queryParams = { ...params, search };
  return useQuery({
    queryKey: patientAccountKeys.receivables(clinicId, queryParams),

    queryFn: ({ signal }) => {
      if (clinicId === null) {
        throw new Error("No hay una clínica seleccionada.");
      }

      return getReceivables(clinicId, queryParams, { signal });
    },

    enabled: clinicId !== null && liveStatus !== "connecting",
    ...paymentQueryPolicy(liveStatus === "connected"),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === clinicId ? previousData : undefined,
    refetchInterval: (query) => liveStatus === "unavailable" && canRefresh(query.state.error) ? PAYMENT_POLL_INTERVAL : false,
    retry: (count, error) => count < 1 && canRefresh(error),
  });
}
