
import { useCallback, useState } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getMyClinics } from "../services/clinicService";
import { useAuth } from "../../../auth/hooks/useAuth";


export const MY_CLINICS_QUERY_KEY = ["my-clinics"] as const;

export function useClinic(enabled: boolean) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [selectedId, setClinicId] = useState<number | null>(null);

  const {
    data = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: MY_CLINICS_QUERY_KEY,
    queryFn: getMyClinics,
    enabled,

    // Mantener los datos frescos durante 5 minutos.
    staleTime: 5 * 60 * 1000,

    retry: 1,
  });

  const suspended = new Set(user?.clinics.filter((clinic) => clinic.plan_suspended || clinic.admin_suspended).map((clinic) => clinic.id));
  const clinics = data.filter((clinic) => !suspended.has(clinic.id));
  const clinicId = clinics.find((clinic) => clinic.id === selectedId)?.id ?? clinics[0]?.id ?? null;

  // Recargar las clínicas manualmente.
  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: MY_CLINICS_QUERY_KEY,
      exact: true,
    });
  }, [queryClient]);

  return {
    clinics,
    clinicId,
    setClinicId,
    loading: isLoading,
    error: error instanceof Error
      ? error.message
      : error
        ? "No se pudieron cargar las clínicas."
        : null,
    reload,
  };
}
