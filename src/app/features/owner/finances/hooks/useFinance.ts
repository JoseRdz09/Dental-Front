import { useCallback, useState } from "react";
import type { Filters, ExpenseItem } from "../types/financeTypes";
import { currentMonth } from "../utils/financeUtils";

import {
  useFinanceCategories,
  useFinanceClinics,
  useFinanceExpenses,
  useFinanceSummary,
} from "./useFinanceQueries";

import { useFinanceMutations } from "./useFinanceMutations";

export function useFinance() {
  const [filters, setFilters] = useState<Filters>({
    clinicId: "",
    month: currentMonth(),
    status: "",
    search: "",
  });

  const setFilter = useCallback(
    <K extends keyof Filters>(key: K, value: Filters[K]) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  const clinicsQuery = useFinanceClinics();
  const categoriesQuery = useFinanceCategories();

  const summaryQuery = useFinanceSummary(
    filters.month,
    filters.clinicId
  );

  const expensesQuery = useFinanceExpenses({
    month: filters.month,
    clinicId: filters.clinicId,
    status: filters.status,
    search: filters.search,
  });

  const mutations = useFinanceMutations();

  const load = useCallback(async () => {
    await Promise.all([
      summaryQuery.refetch(),
      expensesQuery.refetch(),
    ]);
  }, [summaryQuery.refetch, expensesQuery.refetch]);

  const loadCategories = useCallback(async () => {
    await categoriesQuery.refetch();
  }, [categoriesQuery.refetch]);

  const payExpense = async (x: ExpenseItem) => {
    await mutations.payExpense.mutateAsync(x.id);
  };

  const removeExpense = async (x: ExpenseItem) => {
    if (!window.confirm(`¿Eliminar "${x.description}"?`)) return;

    await mutations.deleteExpense.mutateAsync(x.id);
  };

  return {
    clinics: clinicsQuery.data ?? [],
    categories: categoriesQuery.data ?? [],
    summary: summaryQuery.data ?? null,
    expenses: expensesQuery.data ?? [],

    loading:
      clinicsQuery.isLoading ||
      categoriesQuery.isLoading ||
      summaryQuery.isLoading ||
      expensesQuery.isLoading,

    error:
      summaryQuery.error || expensesQuery.error
        ? "No se pudo cargar la información financiera."
        : null,

    filters,
    setFilter,

    load,
    loadCategories,

    payExpense,
    removeExpense,

    saveExpense: mutations.saveExpense.mutateAsync,
    createCategory: mutations.createCategory.mutateAsync,
    toggleCategory: mutations.toggleCategory.mutateAsync,

    isSaving: mutations.saveExpense.isPending,
    isPaying: mutations.payExpense.isPending,
    isDeleting: mutations.deleteExpense.isPending,
  };
}