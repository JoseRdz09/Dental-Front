
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../auth/hooks/useAuth";
import { api } from "../services/inventoryService";
import { inventoryKeys } from "../queryKeys/inventoryKeys";
import type { Product } from "../types/types";

export function useInventoryStock() {
  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id ?? null;

  return useQuery({
    queryKey: inventoryKeys.stock(clinicId),

    queryFn: () =>
      api<Product[]>(`inventory/stock?clinic_id=${clinicId}`),

    enabled: !authLoading && !!clinicId,
  });
}
