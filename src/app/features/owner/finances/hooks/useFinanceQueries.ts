
import { useQuery } from "@tanstack/react-query";
import { api } from "../../../../../lib/axios";

import type {
  Category,
  ExpenseItem,
  Summary,
} from "../types/financeTypes";

import { financeKeys } from "./financeKeys";

const BASE = "/api/finance";

export function useFinanceCategories(clinicId: string) {
  return useQuery({
    queryKey: financeKeys.categories(clinicId),

    enabled: !!clinicId,

    queryFn: async () => {
      const { data } = await api.get<{ data: Category[] }>(
        `${BASE}/categories`
      );

      return data.data;
    },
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
