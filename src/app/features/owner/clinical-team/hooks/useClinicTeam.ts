
import { useCallback, useState } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getClinicsWithTeam } from "../services/clinicTeamServices";
import { useAuth } from "../../../auth/hooks/useAuth";

const CLINIC_TEAM_QUERY_KEY = ["clinic-team"] as const;

export function useReloadClinicTeam() {
  const queryClient = useQueryClient();

  return useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: CLINIC_TEAM_QUERY_KEY,
      exact: true,
    });
  }, [queryClient]);
}

export function useClinicTeam() {
  const reload = useReloadClinicTeam();
  const { user } = useAuth();

  // Obtener todas las clínicas y sus integrantes en una petición.
  const {
    data = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: CLINIC_TEAM_QUERY_KEY,
    queryFn: getClinicsWithTeam,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const suspended = new Set(user?.clinics.filter((clinic) => clinic.plan_suspended || clinic.admin_suspended).map((clinic) => clinic.id));
  const clinics = data.filter((clinic) => !suspended.has(clinic.id));
  const clinicsLoading = isLoading || (isFetching && clinics.length === 0);
  const [selectedId, setClinicId] = useState<number | null>(null);
  const clinic = clinics.find((item) => item.id === selectedId) ?? clinics[0] ?? null;
  const clinicId = clinic?.id ?? null;

  // Obtener integrantes sin realizar otra petición.
  const members = clinic?.team?.data ?? [];
  const total = clinic?.team?.total ?? 0;

  return {
    clinics,
    clinic,
    clinicId,
    setClinicId,

    members,
    total,

    clinicsLoading,
    loading: isLoading,

    error: error instanceof Error
      ? error.message
      : error
        ? "No se pudieron cargar las clínicas."
        : null,

    reload,
    refetch,
  };
}
