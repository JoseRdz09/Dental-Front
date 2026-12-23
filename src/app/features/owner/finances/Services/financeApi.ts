
import { api } from "../../../../../lib/axios";
import type { Category } from "../types/financeTypes";

const BASE = "/api/finance";

export const financeApi = {
  categories: (organizationId: number, signal: AbortSignal) =>
    api.get<{ data: Category[] }>(`${BASE}/categories`, {
      params: { organization_id: organizationId },
      signal,
    })
      .then((r) => r.data.data),

  createCategory: (body: {
    organization_id: number;
    name: string;
    type: string;
    color: string;
  }) => api.post(`${BASE}/categories`, body),

  toggleCategory: (c: Category) =>
    api.put(`${BASE}/categories/${c.id}`, {
      is_active: !c.is_active,
    }),

  saveExpense: (id: number | null, body: Record<string, unknown>) =>
    id
      ? api.put(`${BASE}/expenses/${id}`, body)
      : api.post(`${BASE}/expenses`, body),

  payExpense: (id: number) =>
    api.post(`${BASE}/expenses/${id}/pay`, {}),

  deleteExpense: (id: number) =>
    api.delete(`${BASE}/expenses/${id}`),
};
