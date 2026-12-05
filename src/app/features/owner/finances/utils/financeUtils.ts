import axios from "axios";
import type { ExpenseItem, FormValues } from "../types/financeTypes";

const pad = (n: number) => String(n).padStart(2, "0");

/** Fecha local (no UTC) para no cambiar de mes/día antes de tiempo. */
export const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const currentMonth = (): string => today().slice(0, 7);

export const money = (n: number | string | null | undefined): string =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(n ?? 0));

export const monthLabel = (ym: string): string =>
  new Date(`${ym}-01T12:00:00`).toLocaleDateString("es-MX", { month: "long", year: "numeric" });

export const monthShort = (ym: string): string =>
  new Date(`${ym}-01T12:00:00`).toLocaleDateString("es-MX", { month: "short" });

export const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    return data?.message ?? fallback;
  }
  return fallback;
};

export const METHODS: [string, string][] = [
  ["cash", "Efectivo"],
  ["transfer", "Transferencia"],
  ["card", "Tarjeta"],
  ["other", "Otro"],
];

export const emptyForm = (): FormValues => ({
  expense_category_id: "",
  clinic_id: "",
  supplier: "",
  description: "",
  amount: "",
  expense_date: today(),
  status: "paid",
  due_date: "",
  payment_method: "cash",
  notes: "",
});

export const fromExpense = (x: ExpenseItem): FormValues => ({
  expense_category_id: x.expense_category_id,
  clinic_id: x.clinic_id ?? "",
  supplier: x.supplier ?? "",
  description: x.description,
  amount: x.amount,
  expense_date: x.expense_date,
  status: x.status === "pending" ? "pending" : "paid",
  due_date: x.due_date ?? "",
  payment_method: x.payment_method ?? "cash",
  notes: x.notes ?? "",
});
