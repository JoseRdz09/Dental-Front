export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type PaymentMethod = "cash" | "card" | "transfer";

export interface RecordClinic {
  name: string;
  timezone: string;
}

export interface RecordPatient {
  id: number;
  record_clinical: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  gender: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: "active" | "inactive";
  notes: string | null;
  birth_date: string | null;
  age: number | null;
  created_at: string | null;
}

export interface RecordSummary {
  appointments: number;
  completed: number;
  charged: number;
  paid: number;
  balance: number;
}

export interface RecordItem {
  id: number;
  type: "treatment" | "product" | "extra";
  description: string;
  quantity: number | string;
  unit_price: number | string;
  total: number | string;
}

export interface RecordPayment {
  id: number;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  date: string | null;
}

export interface RecordAppointment {
  id: number;
  title: string;
  status: AppointmentStatus;
  start_at: string;
  notes: string | null;
  dentist: string | null;
  items: RecordItem[];
  payments: RecordPayment[];
  total_cents: number;
  paid_cents: number;
}

export interface PatientRecordData {
  clinic: RecordClinic;
  patient: RecordPatient;
  summary: RecordSummary;
  appointments: RecordAppointment[];
}
