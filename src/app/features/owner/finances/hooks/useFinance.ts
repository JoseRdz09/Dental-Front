import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../../lib/axios"; // instancia de axios con baseURL y token
import type { Category, Clinic, ExpenseItem, Filters, Summary } from "../types/financeTypes";
import { currentMonth, errorMessage } from "../utils/financeUtils";

const BASE = "/api/finance";
const CLINICS_URL = "/api/dashboard-owner/clinics";

/* ------------------------------ API ------------------------------ */
export const financeApi = {
  clinics: () => api.get<{ data: Clinic[] }>(CLINICS_URL).then((r) => r.data.data),
  categories: () => api.get<{ data: Category[] }>(`${BASE}/categories`).then((r) => r.data.data),
  createCategory: (body: { name: string; type: string; color: string }) =>
    api.post(`${BASE}/categories`, body),
  toggleCategory: (c: Category) => api.put(`${BASE}/categories/${c.id}`, { is_active: !c.is_active }),
  saveExpense: (id: number | null, body: Record<string, unknown>) =>
    id ? api.put(`${BASE}/expenses/${id}`, body) : api.post(`${BASE}/expenses`, body),
  payExpense: (id: number) => api.post(`${BASE}/expenses/${id}/pay`, {}),
  deleteExpense: (id: number) => api.delete(`${BASE}/expenses/${id}`),
};

/* ------------------------------ Hook ------------------------------ */
export function useFinance() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({
    clinicId: "",
    month: currentMonth(),
    status: "",
    search: "",
  });
  const abortRef = useRef<AbortController | null>(null);

  const setFilter = useCallback(
    <K extends keyof Filters>(key: K, value: Filters[K]) =>
      setFilters((prev) => ({ ...prev, [key]: value })),
    []
  );

  const range = useMemo(() => {
    const [y, m] = filters.month.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    return { from: `${filters.month}-01`, to: `${filters.month}-${String(last).padStart(2, "0")}` };
  }, [filters.month]);

  const loadCategories = useCallback(async () => {
    setCategories(await financeApi.categories());
  }, []);

  const load = useCallback(async () => {
    abortRef.current?.abort(); // evita respuestas viejas pisando a las nuevas
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const { signal } = ctrl;

    setLoading(true);
    setError(null);
    try {
      const clinic_id = filters.clinicId || undefined;
      const [s, e] = await Promise.all([
        api.get<{ data: Summary }>(`${BASE}/summary`, {
          params: { month: filters.month, clinic_id },
          signal,
        }),
        api.get<{ data: ExpenseItem[] }>(`${BASE}/expenses`, {
          params: {
            clinic_id,
            status: filters.status || undefined,
            search: filters.search || undefined,
            ...range,
            per_page: 50,
          },
          signal,
        }),
      ]);
      setSummary(s.data.data);
      setExpenses(e.data.data);
    } catch (err: unknown) {
      if (axios.isCancel(err)) return;
      setError(errorMessage(err, "No se pudo cargar la información financiera."));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [filters, range]);

  useEffect(() => {
    financeApi.clinics().then(setClinics).catch(() => setClinics([]));
    loadCategories().catch(() => setCategories([]));
  }, [loadCategories]);

  useEffect(() => {
    const t = setTimeout(load, 250); // debounce de búsqueda
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const payExpense = useCallback(
    async (x: ExpenseItem) => {
      await financeApi.payExpense(x.id);
      await load();
    },
    [load]
  );

  const removeExpense = useCallback(
    async (x: ExpenseItem) => {
      if (!window.confirm(`¿Eliminar "${x.description}"?`)) return;
      await financeApi.deleteExpense(x.id);
      await load();
    },
    [load]
  );

  return {
    clinics, categories, summary, expenses, loading, error, filters,
    setFilter, load, loadCategories, payExpense, removeExpense,
  };
}
