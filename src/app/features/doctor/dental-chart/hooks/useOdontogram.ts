import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { getOdontogram, saveOdontogram } from "../services/dentalChartService";
import type { Odontogram } from "../types/dentalChartType";

export function odontogramOptions(userId: number, patientId: number) {
  return queryOptions({
    queryKey: ["odontograms", userId, patientId] as const,
    // Permite compartir el GET en curso durante el remontaje de StrictMode.
    queryFn: () => getOdontogram(patientId),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    retry: false,
  });
}

export function useSaveOdontogram(userId: number, patientId: number) {
  const queryClient = useQueryClient();
  const { queryKey } = odontogramOptions(userId, patientId);

  return useMutation({
    mutationFn: (payload: Odontogram) => saveOdontogram(patientId, payload),
    onSuccess: async (saved) => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      queryClient.setQueryData(queryKey, (current) =>
        current && current.version <= saved.version ? { ...current, ...saved } : current,
      );
    },
  });
}
