
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import { useAuth } from "../../../auth/hooks/useAuth";

import type { Filters, ExpenseItem } from "../types/financeTypes";
import { currentMonth, errorMessage } from "../utils/financeUtils";

import {
  useFinanceExpenses,
  useFinanceSummary,
} from "./useFinanceQueries";

import { useFinanceMutations } from "./useFinanceMutations";

export function useFinance() {
  const {
    availableClinics: clinics,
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

  const summaryQuery = useFinanceSummary(
    filters.month,
    clinicId
  );

  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => window.clearTimeout(timer);
  }, [filters.search]);
  const scope = JSON.stringify([clinicId, filters.month, filters.status, debouncedSearch]);
  const [pagination, setPagination] = useState({ scope, page: 1 });
  const page = pagination.scope === scope ? pagination.page : 1;
  const setPage = (next: number) => setPagination({ scope, page: Math.max(1, next) });

  const expensesQuery = useFinanceExpenses({
    month: filters.month,
    clinicId,
    status: filters.status,
    search: debouncedSearch,
    page,
  }, filters.search === debouncedSearch);

  useEffect(() => {
    if (!expensesQuery.isPlaceholderData && expensesQuery.data && page > expensesQuery.data.last_page) {
      setPagination({ scope, page: expensesQuery.data.last_page });
    }
  }, [expensesQuery.data, expensesQuery.isPlaceholderData, page, scope]);

  const mutations = useFinanceMutations();

  const payExpense = async (x: ExpenseItem) => {
    if (mutations.payExpense.isPending) return;

    const toastId = toast.loading("Marcando gasto como pagado…");
    try {
      await mutations.payExpense.mutateAsync(x.id);
      toast.success("Gasto marcado como pagado.", { id: toastId });
    } catch (error) {
      toast.error(errorMessage(error, "No se pudo marcar el gasto como pagado."), { id: toastId });
    }
  };

  const removeExpense = async (x: ExpenseItem) => {
    await mutations.deleteExpense.mutateAsync(x.id);
  };

  return {
    clinics,
    clinicId,
    activeClinic,
    setActiveClinic,

    summary: summaryQuery.data ?? null,
    expenses: expensesQuery.data?.data ?? [],
    expensePage: expensesQuery.data,
    page,
    setPage,
    expensesLoading: expensesQuery.isFetching || filters.search !== debouncedSearch,

    loading:
      authLoading ||
      (!!clinicId && (
        summaryQuery.isLoading ||
        expensesQuery.isLoading
      )),

    error:
      summaryQuery.error || expensesQuery.error
        ? "No se pudo cargar la información financiera."
        : null,

    filters,
    setFilter,


    payExpense,
    removeExpense,

    saveExpense: mutations.saveExpense.mutateAsync,

    isSaving: mutations.saveExpense.isPending,
    isPaying: mutations.payExpense.isPending,
    isDeleting: mutations.deleteExpense.isPending,
  };
}
