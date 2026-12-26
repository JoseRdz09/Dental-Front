
import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { useAuth } from "../../../auth/hooks/useAuth";

import type {
  AppointmentRange,
  MoveAppointmentPayload,
} from "../types/appointment";

import type { AppointmentSubmitValues } from "../types/appointmentForm";

import {
  createAppointment,
  formValuesToPayload,
  getAppointmentDetail,
  getAppointmentOptions,
  getAppointmentStats,
  getAppointments,
  rescheduleAppointment,
  type AppointmentDetail,
} from "../services/appointmentService";

import {
  EMPTY_APPOINTMENTS,
  EMPTY_OPTIONS,
  EMPTY_STATS,
  NO_CLINIC_MESSAGE,
  STALE_TIME_OPTIONS,
} from "../constants/AppointmentConstants";

import { appointmentKeys } from "../queryKeys/appointmentKeys";

import {
  findAppointmentInCache,
  upsertAppointmentInCache,
} from "../cache/appointmentCache";

import { required } from "../utils/appointmentUtils";
import { updateAppointmentWithItems } from "../utils/updateAppointmentWithItems";
import { useAppointmentLiveStatus } from "./AppointmentUpdatesProvider";
import {
  APPOINTMENT_POLL_INTERVAL,
  APPOINTMENT_STATS_INTERVAL,
  appointmentListPolicy,
  appointmentStatsPolicy,
} from "../cache/appointmentQueryPolicy";
import { invalidatePatientBilling } from "../../payment/cache/paymentCache";
import { usePaymentSubscription } from "../../payment/hooks/PaymentUpdatesProvider";

export function useAppointments(
  start?: string,
  end?: string,
  appointmentId?: string | null,
) {
  const queryClient = useQueryClient();

  const {
    clinics,
    activeClinic,
    setActiveClinic,
    loading: authLoading,
  } = useAuth();

  const hasRange = Boolean(start && end);
  const clinicId = activeClinic?.id ?? null;
  const liveStatus = useAppointmentLiveStatus(clinicId);
  const billingStatus = usePaymentSubscription(clinicId, Boolean(appointmentId));
  const refetchInterval = (query: { state: { error: unknown } }, statistics = false) => {
    const error = query.state.error;
    const accessDenied = isAxiosError(error) && [401, 403, 419].includes(error.response?.status ?? 0);
    if (accessDenied) return false;
    if (liveStatus === "unavailable") return APPOINTMENT_POLL_INTERVAL;
    return statistics && liveStatus === "connected" ? APPOINTMENT_STATS_INTERVAL : false;
  };

  /* ---------- QUERIES ---------- */

  const appointmentsQuery = useQuery({
    queryKey: appointmentKeys.list(clinicId, start, end),

    queryFn: ({ signal }) =>
      getAppointments(
        required(clinicId, NO_CLINIC_MESSAGE),
        required(start, "Falta el rango de fechas de las citas."),
        required(end, "Falta el rango de fechas de las citas."),
        { signal },
      ),

    enabled: clinicId !== null && hasRange && liveStatus !== "connecting",
    ...appointmentListPolicy(liveStatus === "connected"),
    refetchInterval,

    placeholderData: (previous, previousQuery) =>
      typeof previousQuery?.queryKey[1] === "number" &&
      previousQuery.queryKey[1] === clinicId
        ? previous
        : undefined,
  });

  const appointments = appointmentsQuery.data ?? EMPTY_APPOINTMENTS;

  const appointmentDetailQuery = useQuery({
    queryKey: appointmentKeys.detail(clinicId, appointmentId ?? null),

    queryFn: ({ signal }) =>
      getAppointmentDetail(
        required(appointmentId, "No hay una cita seleccionada."),
        { signal },
      ),

    enabled: clinicId !== null && Boolean(appointmentId) && liveStatus !== "connecting" && billingStatus !== "connecting",
    // Payments may have changed while the billing channel was not being watched.
    staleTime: 0,
    refetchOnReconnect: false,
    refetchInterval,
  });

  const appointmentDetail = billingStatus === "connecting" ? null : appointmentDetailQuery.data ?? null;

  const statsQuery = useQuery({
    queryKey: appointmentKeys.stats(clinicId),

    queryFn: ({ signal }) =>
      getAppointmentStats(
        required(clinicId, NO_CLINIC_MESSAGE),
        { signal },
      ),

    enabled: clinicId !== null && liveStatus !== "connecting",
    ...appointmentStatsPolicy,
    refetchInterval: (query) => refetchInterval(query, true),
  });

  const optionsQuery = useQuery({
    queryKey: appointmentKeys.options(clinicId),

    queryFn: ({ signal }) =>
      getAppointmentOptions(
        required(clinicId, NO_CLINIC_MESSAGE),
        { signal },
      ),

    enabled: clinicId !== null,
    staleTime: STALE_TIME_OPTIONS,
  });

  const stats = statsQuery.data ?? EMPTY_STATS;
  const options = optionsQuery.data ?? EMPTY_OPTIONS;

  /* ---------- SINCRONIZACIÓN DE CACHÉ ---------- */

  const refreshStats = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.stats(clinicId),
      }),
    [queryClient, clinicId],
  );

  const syncAppointment = useCallback(
    async (appointment: AppointmentDetail) => {
      if (clinicId === null) return;

      const detailKey = appointmentKeys.detail(clinicId, appointment.id);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: appointmentKeys.clinic(clinicId) }),
        queryClient.cancelQueries({ queryKey: detailKey }),
        queryClient.cancelQueries({ queryKey: appointmentKeys.sync(clinicId, appointment.id) }),
      ]);
      upsertAppointmentInCache(queryClient, clinicId, appointment);
      queryClient.setQueryData(detailKey, appointment);
      if (appointment.patientId !== null && appointment.status === "Completada") {
        void invalidatePatientBilling(queryClient, clinicId, appointment.patientId);
      }
      void queryClient.refetchQueries({
        queryKey: appointmentKeys.clinic(clinicId),
        type: "active",
        predicate: (query) => query.state.data === undefined,
      });
    },
    [queryClient, clinicId],
  );

  /* ---------- SAVE ---------- */

  const saveMutation = useMutation<
    AppointmentDetail,
    Error,
    AppointmentSubmitValues
  >({
    mutationFn: async (values) => {
      const activeClinicId = required(clinicId, NO_CLINIC_MESSAGE);

      if (!values.id) {
        return createAppointment(
          formValuesToPayload(values, activeClinicId),
        );
      }

      const original = queryClient.getQueryData<AppointmentDetail>(
        appointmentKeys.detail(activeClinicId, String(values.id)),
      ) ?? findAppointmentInCache(
        queryClient,
        activeClinicId,
        String(values.id),
      );

      if (!original) {
        throw new Error(
          "No se encontró el detalle original de la cita. Cierra el formulario y vuelve a abrirlo.",
        );
      }

      return updateAppointmentWithItems({
        values,
        original,
        clinicId: activeClinicId,
      });
    },

    onSuccess: async (appointment) => {
      await syncAppointment(appointment);
      void refreshStats();
    },
  });

  /* ---------- MOVE ---------- */

  const moveMutation = useMutation<
    AppointmentDetail,
    Error,
    MoveAppointmentPayload
  >({
    mutationFn: ({ id, range }) =>
      rescheduleAppointment(id, required(clinicId, NO_CLINIC_MESSAGE), range),

    onSuccess: async (appointment) => {
      await syncAppointment(appointment);
      void refreshStats();
    },
  });

  /* ---------- ACCIONES PÚBLICAS ---------- */

  const selectClinic = useCallback(
    (newClinicId: number) => {
      if (
        newClinicId === clinicId ||
        !clinics.some((clinic) => clinic.id === newClinicId)
      ) {
        return;
      }

      setActiveClinic(newClinicId);
    },
    [clinics, clinicId, setActiveClinic],
  );

  const reloadAppointments = useCallback(async () => {
    if (clinicId === null) return;

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.clinic(clinicId),
      }),
      queryClient.invalidateQueries({ queryKey: appointmentKeys.options(clinicId) }),
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.detail(clinicId, appointmentId ?? null),
      }),
      refreshStats(),
    ]);
  }, [queryClient, clinicId, appointmentId, refreshStats]);

  const { mutateAsync: saveAsync } = saveMutation;
  const { mutateAsync: moveAsync } = moveMutation;

  const saveAppointment = useCallback(
    (values: AppointmentSubmitValues) => saveAsync(values),
    [saveAsync],
  );

  const moveAppointment = useCallback(
    async (
      id: string,
      range: AppointmentRange,
    ): Promise<boolean> => {
      try {
        await moveAsync({ id, range });
        return true;
      } catch (error) {
        console.error("Error al mover la cita:", error);
        return false;
      }
    },
    [moveAsync],
  );

  /* ---------- ERROR / RETURN ---------- */

  const queryError =
    appointmentsQuery.error ??
    statsQuery.error ??
    optionsQuery.error ??
    appointmentDetailQuery.error;

  return {
    appointments,
    liveStatus,

    appointmentDetail,
    appointmentDetailLoading: (Boolean(appointmentId) && billingStatus === "connecting") || appointmentDetailQuery.isLoading,
    appointmentDetailFetching: appointmentDetailQuery.isFetching,

    clinics,
    clinicId,
    options,
    stats,

    loading: authLoading || (hasRange && appointmentsQuery.data === undefined && liveStatus === "connecting") || appointmentsQuery.isLoading,
    fetching: appointmentsQuery.isFetching,

    statsLoading: (statsQuery.data === undefined && liveStatus === "connecting") || statsQuery.isLoading,
    optionsLoading: optionsQuery.isLoading,

    error: queryError
      ? queryError instanceof Error
        ? queryError.message
        : "No se pudieron cargar los datos de las citas."
      : null,

    selectClinic,
    reloadAppointments,

    saveAppointment,
    moveAppointment,

    saving: saveMutation.isPending,
    moving: moveMutation.isPending,
  };
}
