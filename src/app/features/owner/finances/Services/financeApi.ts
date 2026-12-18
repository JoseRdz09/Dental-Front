
import { api } from "../../../../../lib/axios";
import type { Category } from "../types/financeTypes";

const BASE = "/api/finance";

export const financeApi = {
  categories: () =>
    api.get<{ data: Category[] }>(`${BASE}/categories`)
      .then((r) => r.data.data),

  createCategory: (body: {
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
