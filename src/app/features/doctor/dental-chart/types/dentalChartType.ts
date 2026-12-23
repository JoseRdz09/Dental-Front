import type { arches, findings } from "../constants/dentalChart";

export type Dentition = keyof typeof arches;
export type Position = "tooth" | "vestibular" | "distal" | "center" | "mesial" | "inner";

export type Finding = keyof typeof findings;
export type Marks = Partial<Record<Position, Finding>>;
export type Chart = Partial<Record<number, Marks>>;

export interface Odontogram {
  version: number;
  notes: string | null;
  findings: { tooth: number; position: Position; finding: Finding }[];
}

export interface PatientOdontogram extends Odontogram {
  patient: {
    id: number;
    first_name: string | null;
    last_name: string | null;
    record_clinical: string;
  };
}
