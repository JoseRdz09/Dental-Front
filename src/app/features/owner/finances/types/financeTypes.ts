export type Category = {
  id: number;
  organization_id: number;
  name: string;
  color: string;
  type: "fixed" | "variable";
  is_active: boolean;
};

export type ExpenseStatus = "pending" | "paid" | "cancelled";

export type ExpensePage = {
  data: ExpenseItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

export type ExpenseItem = {
  id: number;
  clinic_id: number | null;
  expense_category_id: number;
  supplier: string | null;
  description: string;
  amount: string | number;
  expense_date: string;
  due_date: string | null;
  paid_on: string | null;
  status: ExpenseStatus;
  payment_method: string | null;
  notes: string | null;
  category?: { id: number; name: string; color: string } | null;
  clinic?: { id: number; name: string } | null;
};

export type CategoryTotal = {
  id: number;
  name: string;
  color: string;
  type: "fixed" | "variable";
  total: number;
  percent: number;
};

export type TrendPoint = { month: string; income: number; expenses: number; net: number };

export type Summary = {
  month: string;
  income: number;
  expenses: number;
  net: number;
  margin: number | null;
  cashBalance: number;
  payable: { total: number; count: number; overdue: number; overdueCount: number };
  receivable: { total: number; count: number };
  byCategory: CategoryTotal[];
  trend: TrendPoint[];
};

/** Valores del formulario (todo string/number porque vienen de inputs). */
export type FormValues = {
  expense_category_id: string | number;
  clinic_id: string | number;
  supplier: string;
  description: string;
  amount: string | number;
  expense_date: string;
  status: "paid" | "pending";
  due_date: string;
  payment_method: string;
  notes: string;
};

/** null = cerrado; { expense: null } = nuevo; { expense } = edición */
export type FormState = { expense: ExpenseItem | null } | null;

export type Filters = {
  month: string;
  status: string;
  search: string;
};
