
import type {
  Doctor,
  PrescriptionFormData,
} from "../types/prescriptionsTypes";

// ------------------------------------
// FORMULARIO VACÍO
// ------------------------------------

export const createEmptyForm = (): PrescriptionFormData => ({
  diagnosis: "",
  allergies: "",
  weight: "",
  medications: [""],
  instructions: "",
});

// ------------------------------------
// DATOS DEL MÉDICO
// ------------------------------------

export const EMPTY_DOCTOR: Doctor = {
  doctor_name: "",
  doctor_license: "",
  doctor_institution: "",
};
