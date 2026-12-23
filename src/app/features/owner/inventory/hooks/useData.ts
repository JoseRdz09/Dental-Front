
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../services/inventoryService";
import { useAuth } from "../../../auth/hooks/useAuth";

interface UseDataResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useData<T>(
  endpoint: string,
  enabled: boolean = true
): UseDataResult<T> {
  const { activeClinic, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const clinicId = activeClinic?.id
    ? Number(activeClinic.id)
    : null;

  const separator = endpoint.includes("?") ? "&" : "?";

  const url = `${endpoint}${separator}clinic_id=${clinicId}`;

  const query = useQuery({
    queryKey: ["inventory", clinicId, endpoint],

    queryFn: () => api<T>(url),

    enabled:
      !authLoading &&
      enabled &&
      Boolean(endpoint) &&
      clinicId !== null,
  });

  const reload = () => {
    queryClient.invalidateQueries({
      queryKey: ["inventory", clinicId, endpoint],
    });
  };

  return {
    data: query.data ?? null,
    loading: authLoading || query.isLoading,
    error: query.error
      ? query.error instanceof Error
        ? query.error.message
        : "Error al obtener los datos."
      : null,
    reload,
  };
}
