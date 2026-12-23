import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../auth/hooks/useAuth";
import { financeApi } from "../Services/financeApi";
import { financeKeys } from "./financeKeys";

export function useFinanceCategoryMutations() {
  const queryClient = useQueryClient();
  const { activeOrganization } = useAuth();

  const invalidateCategories = () =>
    queryClient.invalidateQueries({ queryKey: financeKeys.categories });

  const createCategory = useMutation({
    mutationFn: (body: Omit<Parameters<typeof financeApi.createCategory>[0], "organization_id">) => {
      if (!activeOrganization) throw new Error("Selecciona una organización.");
      return financeApi.createCategory({ ...body, organization_id: activeOrganization.id });
    },
    onSuccess: invalidateCategories,
  });

  const toggleCategory = useMutation({
    mutationFn: financeApi.toggleCategory,
    onSuccess: invalidateCategories,
  });

  return { createCategory, toggleCategory };
}

export function useFinanceMutations() {
  const queryClient = useQueryClient();

  const invalidateExpenses = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: financeKeys.summaries }),
      queryClient.invalidateQueries({ queryKey: financeKeys.expenseLists }),
    ]);
  };

  const saveExpense = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number | null;
      body: Record<string, unknown>;
    }) => financeApi.saveExpense(id, body),

    onSuccess: invalidateExpenses,
  });

  const payExpense = useMutation({
    mutationFn: financeApi.payExpense,

    onSuccess: invalidateExpenses,
  });

  const deleteExpense = useMutation({
    mutationFn: financeApi.deleteExpense,

    onSuccess: invalidateExpenses,
  });

  return {
    saveExpense,
    payExpense,
    deleteExpense,
  };
}
