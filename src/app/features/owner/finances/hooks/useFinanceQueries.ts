
import { useQuery } from "@tanstack/react-query";
import { api } from "../../../../../lib/axios";
import { useAuth } from "../../../auth/hooks/useAuth";
import { financeApi } from "../Services/financeApi";

import type {
  ExpensePage,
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
  return useQuery<Summary>({
    queryKey: financeKeys.summary(month, clinicId),

    enabled: !!clinicId,

    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: Summary }>(
        `${BASE}/summary`,
        {
          signal,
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
  page: number;
}, enabled = true) {
  const [y, m] = filters.month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();

  const from = `${filters.month}-01`;
  const to = `${filters.month}-${String(last).padStart(2, "0")}`;

  return useQuery<ExpensePage>({
    queryKey: financeKeys.expenses(filters),

    enabled: !!filters.clinicId && enabled,
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
    placeholderData: (previousData, previousQuery) => {
      const previous = previousQuery?.queryKey[2] as typeof filters | undefined;
      return previous?.clinicId === filters.clinicId && previous.month === filters.month
        ? previousData
        : undefined;
    },

    queryFn: async ({ signal }) => {
      const { data } = await api.get<ExpensePage>(
        `${BASE}/expenses`,
        {
          signal,
          params: {
            clinic_id: filters.clinicId,
            status: filters.status || undefined,
            search: filters.search || undefined,
            from,
            to,
            per_page: 15,
            page: filters.page,
          },
        }
      );

      return data;
    },
  });
}
