
import type {
  Doctor,
  FormItem,
  ItemName,
  PrescriptionFormData,
} from "../types/prescriptionsTypes";

export const ITEM_FIELDS: [ItemName, string][] = [
  ["medication", "Medicamento (nombre genérico)"],
  ["presentation", "Presentación"],
  ["dose", "Dosis"],
  ["frequency", "Frecuencia"],
  ["duration", "Duración"],
];

export const ROUTES = [
  "Oral",
  "Sublingual",
  "Tópica",
  "Inhalada",
  "Oftálmica",
  "Ótica",
  "Nasal",
  "Intramuscular",
  "Intravenosa",
  "Subcutánea",
  "Rectal",
  "Vaginal",
];

export const MAX_ITEMS = 10;

export const createEmptyItem = (): FormItem => ({
  key: crypto.randomUUID(),
  medication: "",
  presentation: "",
  dose: "",
  route: "Oral",
  frequency: "",
  duration: "",
});

export const createEmptyForm = (): PrescriptionFormData => ({
  diagnosis: "",
  allergies: "",
  weight: "",
  instructions: "",
  items: [createEmptyItem()],
});

export const EMPTY_DOCTOR: Doctor = {
  doctor_name: "",
  doctor_license: "",
  doctor_institution: "",
};
