
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../auth/hooks/useAuth";
import { api } from "../services/inventoryService";
import { inventoryKeys } from "../queryKeys/inventoryKeys";
import type { Batch } from "../types/types";

export function useInventoryBatches() {
  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id ?? null;

  return useQuery({
    queryKey: inventoryKeys.batches(clinicId),

    queryFn: () =>
      api<Batch[]>(`inventory/batches?clinic_id=${clinicId}`),

    enabled: !authLoading && !!clinicId,
  });
}
