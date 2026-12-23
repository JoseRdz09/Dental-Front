
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useAuth } from "../../../auth/hooks/useAuth";
import { useClinic } from "../../clinics/hooks/useClinic";
import { dashboardService } from "../services/dashboardService";

const getLocalDate = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const useDashboard = () => {
  const {
    activeClinic,
    activeOrganization,
    setActiveClinic,
    loading: authLoading,
    isOwner,
    isClinicAdmin,
  } = useAuth();
  const { clinics, loading: clinicsLoading, error: clinicsError } = useClinic();

  const [date, setDate] = useState<string>(getLocalDate);
  const [selectedClinicId, setSelectedClinicId] = useState<number | null>();

  const availableClinics =
    isOwner && activeOrganization
      ? clinics.filter(
          (clinic) =>
            clinic.organization_id === activeOrganization.id
        )
      : clinics;

  // null significa todas las clínicas
  const allClinics = selectedClinicId === null;
  const preferredClinicId = selectedClinicId ?? activeClinic?.id;
  const clinicId = allClinics
    ? null
    : availableClinics.find((clinic) => clinic.id === preferredClinicId)?.id ??
      availableClinics[0]?.id ??
      null;

  const canLoadDashboard =
    !authLoading && !clinicsLoading && availableClinics.length > 0;

  const handleClinicChange = (value: number | null) => {
    setSelectedClinicId(value);
    if (value !== null) {
      setActiveClinic(value);
    }
  };

  const statsQuery = useQuery({
    queryKey: [
      "dashboard-owner",
      "stats",
      allClinics ? "all" : clinicId,
      date,
    ],

    queryFn: ({ signal }) =>
      dashboardService.getStats(clinicId, date, signal),

    enabled: canLoadDashboard,

    placeholderData: keepPreviousData,
  });

  const teamQuery = useQuery({
    queryKey: [
      "dashboard-owner",
      "team",
      allClinics ? "all" : clinicId,
    ],

    queryFn: ({ signal }) =>
      dashboardService.getTeam(clinicId, signal),

    enabled: canLoadDashboard,
  });

  return {
    clinics: availableClinics,
    organizationName: activeOrganization?.name,

    clinicId,
    allClinics,
    setClinicId: handleClinicChange,

    date,
    setDate,

    stats: statsQuery.data ?? null,
    team: teamQuery.data ?? [],

    loading: authLoading || clinicsLoading || statsQuery.isLoading,

    error: clinicsError
      ? "No se pudieron cargar las clínicas."
      : statsQuery.isError
        ? "No se pudieron cargar las estadísticas."
        : null,

    isOwner,
    isClinicAdmin,
  };
};
