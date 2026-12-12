import { api } from "../../../../../lib/axios";
import type { Category, Clinic } from "../types/financeTypes";

const BASE = "/api/finance";
const CLINICS_URL = "/api/dashboard-owner/clinics";

export const financeApi = {
  clinics: () =>
    api.get<{ data: Clinic[] }>(CLINICS_URL).then((r) => r.data.data),

  categories: () =>
    api.get<{ data: Category[] }>(`${BASE}/categories`).then((r) => r.data.data),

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