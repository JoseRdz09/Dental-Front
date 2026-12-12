import { useQuery } from "@tanstack/react-query";
import { api } from "../../../../../lib/axios";
import type {
  Category,
  Clinic,
  ExpenseItem,
  Summary,
} from "../types/financeTypes";
import { financeKeys } from "./financeKeys";

const BASE = "/api/finance";

export function useFinanceClinics() {
  return useQuery({
    queryKey: financeKeys.clinics(),
    queryFn: async () => {
      const { data } = await api.get<{ data: Clinic[] }>(
        "/api/dashboard-owner/clinics"
      );
      return data.data;
    },
  });
}

export function useFinanceCategories() {
  return useQuery({
    queryKey: financeKeys.categories(),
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
    queryFn: async () => {
      const { data } = await api.get<{ data: Summary }>(
        `${BASE}/summary`,
        {
          params: {
            month,
            clinic_id: clinicId || undefined,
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

    queryFn: async () => {
      const { data } = await api.get<{ data: ExpenseItem[] }>(
        `${BASE}/expenses`,
        {
          params: {
            clinic_id: filters.clinicId || undefined,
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