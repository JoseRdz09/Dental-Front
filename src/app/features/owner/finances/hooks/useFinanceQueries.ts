
import { useQuery } from "@tanstack/react-query";
import { api } from "../../../../../lib/axios";
import { useAuth } from "../../../auth/hooks/useAuth";
import { financeApi } from "../Services/financeApi";

import type {
  ExpenseItem,
  Summary,
} from "../types/financeTypes";

import { financeKeys } from "./financeKeys";

const BASE = "/api/finance";

export function useFinanceCategories() {
  const { activeOrganization } = useAuth();
  const organizationId = activeOrganization?.id;
  return useQuery({
    queryKey: [...financeKeys.categories, organizationId],
    enabled: organizationId !== undefined,
    queryFn: ({ signal }) => financeApi.categories(organizationId!, signal),
    staleTime: 5 * 60 * 1000,
  });
}

export function useFinanceSummary(month: string, clinicId: string) {
  return useQuery({
    queryKey: financeKeys.summary(month, clinicId),

    enabled: !!clinicId,

    queryFn: async () => {
      const { data } = await api.get<{ data: Summary }>(
        `${BASE}/summary`,
        {
          params: {
            month,
            clinic_id: clinicId,
          },
        }
      );

      return data.data;
    },
  });
}

export function useFinanceExpenses(filters: {
  month: string;
  clinicId: string;
  status: string;
  search: string;
}) {
  const [y, m] = filters.month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();

  const from = `${filters.month}-01`;
  const to = `${filters.month}-${String(last).padStart(2, "0")}`;

  return useQuery({
    queryKey: financeKeys.expenses(filters),

    enabled: !!filters.clinicId,

    queryFn: async () => {
      const { data } = await api.get<{ data: ExpenseItem[] }>(
        `${BASE}/expenses`,
        {
          params: {
            clinic_id: filters.clinicId,
            status: filters.status || undefined,
            search: filters.search || undefined,
            from,
            to,
            per_page: 50,
          },
        }
      );

      return data.data;
    },
  });
}
