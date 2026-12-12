
import type {
  ChangeEvent,
  InputHTMLAttributes,
} from "react";

export type Doctor = {
  doctor_name: string;
  doctor_license: string;
  doctor_institution: string;
};

export type Dentist = {
  id: number;
  name: string;
  professional_license: string | null;
  institution: string | null;
};

export type PrescriptionFormData = {
  diagnosis: string;
  allergies: string;
  weight: string;
  medications: string[];
  instructions: string;
};

export type PrescriptionDraft = Doctor & {
  diagnosis: string;
  allergies: string | null;
  weight: string | number | null;
  medications: string[];
  instructions: string | null;
};

export type Prescription = PrescriptionDraft & {
  id: number;
  folio: string;
  issued_at: string;
};

export type Patient = {
  id: number;
  first_name: string;
  last_name: string;
  record_clinical: string;
  status: string;
  birth_date?: string | null;
  gender?: string | null;
};

export type PrescriptionContext = {
  patient: Patient;
  clinic: string;
  dentists: Dentist[];
  history: Prescription[];
};

export type FieldChange = ChangeEvent<
  HTMLInputElement | HTMLTextAreaElement
>;

export type PrescriptionFieldProps = {
  label: string;
  value: string;
  onChange?: (e: FieldChange) => void;
  area?: boolean;
  rows?: number;
  type?: InputHTMLAttributes<HTMLInputElement>["type"];
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  maxLength?: number;
  min?: string;
  max?: string;
  step?: string;
};
