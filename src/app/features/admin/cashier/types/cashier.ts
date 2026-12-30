export interface CashierTotals {
  cash_cents: number;
  card_cents: number;
  transfer_cents: number;
  other_cents: number;
  total_cents: number;
  cancelled_cents: number;
  payment_count: number;
}

export interface CashierCut {
  id: number;
  opening_cents: number;
  expected_cents: number;
  counted_cents: number;
  difference_cents: number;
  declared_card_cents: number | null;
  declared_transfer_cents: number | null;
  card_difference_cents: number | null;
  transfer_difference_cents: number | null;
  closed_by_id: number;
  closed_by_name: string;
  authorized_by_id: number;
  authorized_by_name: string;
  closed_at: string;
  timezone: string;
  late_close_reason: string | null;
  correction: {
    id: number;
    original_counted_cents: number;
    corrected_by_name: string;
    authorized_by_name: string;
    reason: string;
    corrected_at: string;
  } | null;
}

export interface CashierRegister {
  operator_id: number;
  operator_name: string;
  shift_number: number;
  totals: CashierTotals;
  revision: string | null;
  can_open: boolean;
  opening_schedules: CashierShiftSchedule[];
  daily_limit_reached: boolean;
  shift: {
    id: number;
    opening_cents: number;
    opened_by_id: number;
    opened_by_name: string;
    authorized_by_id: number;
    authorized_by_name: string;
    opened_at: string;
    timezone: string;
    schedule: CashierShiftIdentity | null;
  } | null;
  cut: CashierCut | null;
}

export interface CashierAuthorizer {
  id: number;
  name: string;
}

export interface CashierShiftIdentity {
  id: number;
  name: string;
  starts_at: string;
  ends_at: string;
}

export interface CashierShiftSchedule extends CashierShiftIdentity {
  is_active: boolean;
}

export interface CashierSummary {
  business_date: string;
  today: string;
  timezone: string;
  next_day_in_ms: number;
  next_schedule_change_in_ms: number | null;
  registers: CashierRegister[];
  unassigned_totals: CashierTotals | null;
  authorizers: CashierAuthorizer[];
  shift_schedules: CashierShiftSchedule[];
  overdue_shifts: { id: number; operator_name: string; business_date: string; schedule: CashierShiftIdentity | null }[];
  day_status: { open_shifts: number; closed_cuts: number; pending_movements: boolean };
}

export interface CashierConcept {
  type: string;
  description: string;
  quantity: number;
}

export interface CashierReceiptPayment {
  id: number;
  method: string;
  paid_at: string;
  amount_cents: number;
  applications: {
    id: number;
    title: string;
    appointment_at: string | null;
    amount_cents: number;
    concepts: CashierConcept[];
  }[];
}

export interface CashierPaymentBreakdown {
  source: "live" | "snapshot" | "historical";
  concepts: CashierConcept[];
  appointment_payments: CashierReceiptPayment[];
  debt_payments: CashierReceiptPayment[];
}

export interface OpenCashierShiftPayload {
  business_date: string;
  operator_id: number;
  authorizer_id: number;
  pin: string;
  opening_cents: number;
  schedule_id: number;
}

export interface CloseCashierPayload extends Omit<OpenCashierShiftPayload, "opening_cents" | "schedule_id"> {
  revision: string;
  shift_id?: number;
  late_close_reason?: string;
  opening_cents?: number;
  counted_cents: number;
  declared_card_cents: number;
  declared_transfer_cents: number;
  confirm_physical_count: boolean;
}

export type CorrectCashierCountPayload = Pick<CloseCashierPayload, "authorizer_id" | "pin" | "counted_cents" | "confirm_physical_count"> & {
  declared_card_cents?: number;
  declared_transfer_cents?: number;
  correction_id: number | null;
  reason: string;
};
