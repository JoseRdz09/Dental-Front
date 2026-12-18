
import { useCallback, useState } from "react";

import { useAuth } from "../../../auth/hooks/useAuth";

import type { Filters, ExpenseItem } from "../types/financeTypes";
import { currentMonth } from "../utils/financeUtils";

import {
  useFinanceCategories,
  useFinanceExpenses,
  useFinanceSummary,
} from "./useFinanceQueries";

import { useFinanceMutations } from "./useFinanceMutations";

export function useFinance() {
  const {
    clinics,
    activeClinic,
    setActiveClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id
    ? String(activeClinic.id)
    : "";

  const [filters, setFilters] = useState<Filters>({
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

  const categoriesQuery = useFinanceCategories(clinicId);

  const summaryQuery = useFinanceSummary(
    filters.month,
    clinicId
  );

  const expensesQuery = useFinanceExpenses({
    month: filters.month,
    clinicId,
    status: filters.status,
    search: filters.search,
  });

  const mutations = useFinanceMutations();

  const load = useCallback(async () => {
    if (!clinicId) return;

    await Promise.all([
      summaryQuery.refetch(),
      expensesQuery.refetch(),
    ]);
  }, [clinicId, summaryQuery.refetch, expensesQuery.refetch]);

  const loadCategories = useCallback(async () => {
    if (!clinicId) return;

    await categoriesQuery.refetch();
  }, [clinicId, categoriesQuery.refetch]);

  const payExpense = async (x: ExpenseItem) => {
    await mutations.payExpense.mutateAsync(x.id);
  };

  const removeExpense = async (x: ExpenseItem) => {
    if (!window.confirm(`¿Eliminar "${x.description}"?`)) return;

    await mutations.deleteExpense.mutateAsync(x.id);
  };

  return {
    clinics,
    clinicId,
    activeClinic,
    setActiveClinic,

    categories: categoriesQuery.data ?? [],
    summary: summaryQuery.data ?? null,
    expenses: expensesQuery.data ?? [],

    loading:
      authLoading ||
      (!!clinicId && (
        categoriesQuery.isLoading ||
        summaryQuery.isLoading ||
        expensesQuery.isLoading
      )),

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
