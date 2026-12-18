
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useAuth } from "../../../auth/hooks/useAuth";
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
    clinics,
    activeClinic,
    activeOrganization,
    setActiveClinic,
    loading: authLoading,
    isOwner,
    isClinicAdmin,
  } = useAuth();

  const [date, setDate] = useState<string>(getLocalDate);
  const [allClinics, setAllClinics] = useState(false);

  const availableClinics =
    isOwner && activeOrganization
      ? clinics.filter(
          (clinic) =>
            clinic.organization_id === activeOrganization.id
        )
      : clinics;

  // null significa todas las clínicas
  const clinicId = allClinics
    ? null
    : activeClinic?.id ?? null;

  const handleClinicChange = (value: number | null) => {
    if (value === null) {
      setAllClinics(true);
      return;
    }

    setAllClinics(false);
    setActiveClinic(value);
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

    enabled: !authLoading && (allClinics || !!clinicId),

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

    enabled: !authLoading && (allClinics || !!clinicId),
  });

  return {
    clinics: availableClinics,

    clinicId,
    allClinics,
    setClinicId: handleClinicChange,

    date,
    setDate,

    stats: statsQuery.data ?? null,
    team: teamQuery.data ?? [],

    loading: authLoading || statsQuery.isLoading,

    error: statsQuery.isError
      ? "No se pudieron cargar las estadísticas."
      : null,

    isOwner,
    isClinicAdmin,
  };
};
