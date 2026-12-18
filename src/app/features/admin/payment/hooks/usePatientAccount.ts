
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { appointmentKeys } from "../../../admin/appointments";

import {
  cancelPatientPayment,
  createPatientPayment,
  getPatientAccount,
  getReceivables,
  type CreatePatientPaymentInput,
  type PatientAccount,
} from "../services/patientAccountService";

import { patientAccountKeys } from "../../patients/queryKeys/patientAccountKeys";

const STALE_TIME = 15 * 1000;

/** Adeudo y desglose por cita de un paciente. */
export function usePatientAccount(
  clinicId: number | null,
  patientId: number | null,
) {
  return useQuery({
    queryKey: patientAccountKeys.account(clinicId, patientId),

    queryFn: ({ signal }) =>
      getPatientAccount(
        clinicId as number,
        patientId as number,
        { signal },
      ),

    enabled: clinicId !== null && patientId !== null,
    staleTime: STALE_TIME,
  });
}

/**
 * Abonos y cancelaciones.
 * Guarda la cuenta actualizada e invalida las citas y los adeudos.
 */
export function usePatientPaymentActions(
  clinicId: number,
  patientId: number,
) {
  const queryClient = useQueryClient();

  const onSuccess = async (account: PatientAccount) => {
    queryClient.setQueryData(
      patientAccountKeys.account(clinicId, patientId),
      account,
    );

    await Promise.all([
      // Actualiza las listas de citas.
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.all,
      }),

      // Actualiza los detalles de las citas.
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.detailAll,
      }),

      // Actualiza la lista de pacientes con adeudos.
      queryClient.invalidateQueries({
        queryKey: patientAccountKeys.receivables(clinicId),
      }),
    ]);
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
  return useQuery({
    queryKey: patientAccountKeys.receivables(clinicId, params),

    queryFn: ({ signal }) => {
      if (clinicId === null) {
        throw new Error("No hay una clínica seleccionada.");
      }

      return getReceivables(clinicId, params, { signal });
    },

    enabled: clinicId !== null,
    staleTime: STALE_TIME,
    placeholderData: (previousData) => previousData,
  });
}
