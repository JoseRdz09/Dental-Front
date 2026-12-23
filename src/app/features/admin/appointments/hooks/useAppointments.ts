
import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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
  STALE_TIME_DEFAULT,
  STALE_TIME_OPTIONS,
} from "../constants/AppointmentConstants";

import { appointmentKeys } from "../queryKeys/appointmentKeys";

import {
  findAppointmentInCache,
  upsertAppointmentInCache,
} from "../cache/appointmentCache";

import { required } from "../utils/appointmentUtils";
import { updateAppointmentWithItems } from "../utils/updateAppointmentWithItems";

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

    enabled: clinicId !== null && hasRange,
    staleTime: STALE_TIME_DEFAULT,

    placeholderData: (previous, previousQuery) =>
      typeof previousQuery?.queryKey[1] === "number" &&
      previousQuery.queryKey[1] === clinicId
        ? previous
        : undefined,
  });

  const appointments = appointmentsQuery.data ?? EMPTY_APPOINTMENTS;

  const detailFromList = useMemo(
    () =>
      appointmentId
        ? (appointments.find((item) => item.id === appointmentId) ?? null)
        : null,
    [appointments, appointmentId],
  );

  const appointmentDetailQuery = useQuery({
    queryKey: appointmentKeys.detail(clinicId, appointmentId ?? null),

    queryFn: ({ signal }) =>
      getAppointmentDetail(
        required(appointmentId, "No hay una cita seleccionada."),
        { signal },
      ),

    enabled: clinicId !== null && Boolean(appointmentId) && !detailFromList,
    staleTime: STALE_TIME_DEFAULT,
  });

  const appointmentDetail =
    detailFromList ?? appointmentDetailQuery.data ?? null;

  const statsQuery = useQuery({
    queryKey: appointmentKeys.stats(clinicId),

    queryFn: ({ signal }) =>
      getAppointmentStats(
        required(clinicId, NO_CLINIC_MESSAGE),
        { signal },
      ),

    enabled: clinicId !== null,
    staleTime: STALE_TIME_DEFAULT,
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
      ]);
      upsertAppointmentInCache(queryClient, clinicId, appointment);
      queryClient.setQueryData(detailKey, appointment);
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

      const original = findAppointmentInCache(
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

    appointmentDetail,
    appointmentDetailLoading: appointmentDetailQuery.isLoading,
    appointmentDetailFetching: appointmentDetailQuery.isFetching,

    clinics,
    clinicId,
    options,
    stats,

    loading: authLoading || appointmentsQuery.isLoading,
    fetching: appointmentsQuery.isFetching,

    statsLoading: statsQuery.isLoading,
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
