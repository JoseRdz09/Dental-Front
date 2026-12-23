import { useQuery } from "@tanstack/react-query";

import { useAuth } from "../../../auth/hooks/useAuth";
import { api } from "../services/inventoryService";
import { inventoryKeys } from "../queryKeys/inventoryKeys";
import type { Report } from "../types/types";

interface ReportFilters {
  from: string;
  to: string;
}

export function useInventoryReports({
  from,
  to,
}: ReportFilters) {
  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id
    ? Number(activeClinic.id)
    : null;

  return useQuery({
    queryKey: inventoryKeys.reports(clinicId, from, to),

    queryFn: () => {
      const params = new URLSearchParams({
        clinic_id: String(clinicId),
      });

      if (from) params.set("from", from);
      if (to) params.set("to", to);

      return api<Report>(
        `inventory/reports?${params.toString()}`
      );
    },

    enabled: !authLoading && clinicId !== null,
  });
}