import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../../../../lib/axios";
import type { Category } from "../types/financeTypes";
import { financeKeys } from "./financeKeys";

const BASE = "/api/finance";

export function useFinanceMutations() {
  const queryClient = useQueryClient();

  const invalidateFinance = () => {
    return queryClient.invalidateQueries({
      queryKey: financeKeys.all,
    });
  };

  const createCategory = useMutation({
    mutationFn: (body: {
      name: string;
      type: string;
      color: string;
    }) => api.post(`${BASE}/categories`, body),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [...financeKeys.all, "categories"],
      });
    },
  });

  const toggleCategory = useMutation({
    mutationFn: (category: Category) =>
      api.put(`${BASE}/categories/${category.id}`, {
        is_active: !category.is_active,
      }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [...financeKeys.all, "categories"],
      });
    },
  });

  const saveExpense = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number | null;
      body: Record<string, unknown>;
    }) =>
      id
        ? api.put(`${BASE}/expenses/${id}`, body)
        : api.post(`${BASE}/expenses`, body),

    onSuccess: invalidateFinance,
  });

  const payExpense = useMutation({
    mutationFn: (id: number) =>
      api.post(`${BASE}/expenses/${id}/pay`, {}),

    onSuccess: invalidateFinance,
  });

  const deleteExpense = useMutation({
    mutationFn: (id: number) =>
      api.delete(`${BASE}/expenses/${id}`),

    onSuccess: invalidateFinance,
  });

  return {
    createCategory,
    toggleCategory,
    saveExpense,
    payExpense,
    deleteExpense,
  };
}