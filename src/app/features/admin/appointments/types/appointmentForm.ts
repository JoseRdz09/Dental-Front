
import type {
  AppointmentStatus,
} from "./appointment";

export type AppointmentFormItem =
  | {
      id?: number;
      type: "treatment";
      treatmentId: number;
      quantity: number;
      savedPrice?: { description: string; unitPrice: number; total: number };
    }
  | {
      id?: number;
      type: "product" | "extra";
      description: string;
      quantity: number;
      unitPrice: number;
    };


export interface AppointmentFormValues {
  id?: string;

  patientId: number | null;
  dentistUserId: number | null;

  items: AppointmentFormItem[];

  details: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;

  payment: PaymentFormValues;
}

export interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string[] | string>;
}

export interface ApiError {
  response?: {
    status?: number;
    data?: ApiErrorResponse;
  };
  message?: string;
}

// Payment

export type PaymentMethod = "cash" | "card" | "transfer";

export interface PaymentFormValues {
  amount: string;
  method: PaymentMethod;
  reference: string;
}

export type AppointmentSubmitValues = Omit<AppointmentFormValues, "payment"> & {
  payment: { amount: number; method: PaymentMethod; reference: string | null } | null;
  idempotencyKey: string;
  originalItemIds?: number[];
};
