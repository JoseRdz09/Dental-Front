import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../auth/hooks/useAuth";

import type {
  Doctor,
  Prescription,
  PrescriptionContext,
  PrescriptionDraft,
  PrescriptionFormData,
} from "../types/prescriptionsTypes";

import {
  createEmptyForm,
  EMPTY_DOCTOR,
} from "../constants/prescriptionsConstants";
import { prescriptionsService } from "../services/prescriptionService";
import { getPrescriptionError } from "../utils/prescriptionsUtils";

const MAX_MEDICATIONS = 20;

const prescriptionKeys = {
  all: ["prescriptions"] as const,
  patients: (clinicId?: number) => [...prescriptionKeys.all, "patients", clinicId] as const,
  patientContext: (patientId: string) =>
    [...prescriptionKeys.all, "patient", patientId] as const,
};

type EditablePrescriptionField = Exclude<
  keyof PrescriptionFormData,
  "medications"
>;

type CreateVariables = {
  patientId: number;
  doctorId: number;
  draft: PrescriptionDraft;
};

export default function usePrescriptions() {
  const queryClient = useQueryClient();
  const { activeClinic, user } = useAuth();
  const clinicId = activeClinic?.id;

  const [patientId, setPatientId] = useState("");
  const [form, setForm] = useState<PrescriptionFormData>(createEmptyForm);
  const [saved, setSaved] = useState<Prescription | null>(null);

  // ------------------------------------
  // CONSULTAS
  // ------------------------------------

  const patientsQuery = useQuery({
    queryKey: prescriptionKeys.patients(clinicId),
    queryFn: () => prescriptionsService.getPatients(clinicId!),
    enabled: clinicId !== undefined,
  });

  const patientQuery = useQuery({
    queryKey: prescriptionKeys.patientContext(patientId),
    queryFn: () => prescriptionsService.getPatientContext(patientId),
    enabled: !!patientId,
  });

  const patient = patientQuery.data?.patient ?? null;
  const signedInDoctor = patientQuery.data?.dentists.find(
    (dentist) => dentist.id === user?.id
  );

  const doctor: Doctor = signedInDoctor
    ? {
        doctor_name: signedInDoctor.name,
        doctor_license: signedInDoctor.professional_license ?? "",
        doctor_institution: signedInDoctor.institution ?? "",
      }
    : EMPTY_DOCTOR;

  // ------------------------------------
  // GENERAR RECETA
  // ------------------------------------

  const createMutation = useMutation({
    mutationFn: async ({ patientId, doctorId, draft }: CreateVariables) => {
      if (draft.medications.length === 0) {
        throw new Error("Escribe al menos un medicamento.");
      }

      return prescriptionsService.create(patientId, doctorId, draft);
    },

    onSuccess: (prescription, variables) => {
      setSaved(prescription);

      queryClient.setQueryData<PrescriptionContext>(
        prescriptionKeys.patientContext(String(variables.patientId)),
        (current) =>
          current && {
            ...current,
            history: [
              prescription,
              ...current.history.filter((item) => item.id !== prescription.id),
            ],
          }
      );
    },
  });

  const createPrescription = () => {
    if (!patient || !signedInDoctor || createMutation.isPending || saved) return;

    createMutation.mutate({
      patientId: patient.id,
      doctorId: signedInDoctor.id,
      draft: {
        ...doctor,
        diagnosis: form.diagnosis.trim(),
        allergies: form.allergies.trim() || null,
        weight: form.weight || null,
        medications: form.medications.map((m) => m.trim()).filter(Boolean),
        instructions: form.instructions.trim() || null,
      },
    });
  };

  // ------------------------------------
  // REINICIO Y SELECCIÓN
  // ------------------------------------

  const resetPrescription = () => {
    setForm(createEmptyForm());
    setSaved(null);
    createMutation.reset();
  };

  const viewPrescription = (prescription: Prescription) => {
    createMutation.reset(); // limpia errores de un guardado anterior
    setSaved(prescription);
  };

  const selectPatient = (id: string) => {
    setPatientId(id);
    resetPrescription();
  };

  // ------------------------------------
  // FORMULARIO
  // ------------------------------------

  const updateField = (name: EditablePrescriptionField, value: string) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updateMedication = (index: number, value: string) => {
    setForm((current) => ({
      ...current,
      medications: current.medications.map((medication, i) =>
        i === index ? value : medication
      ),
    }));
  };

  const addMedication = () => {
    setForm((current) =>
      current.medications.length >= MAX_MEDICATIONS
        ? current
        : { ...current, medications: [...current.medications, ""] }
    );
  };

  const removeMedication = (index: number) => {
    // Siempre debe existir al menos un cuadro.
    setForm((current) =>
      current.medications.length <= 1
        ? current
        : {
            ...current,
            medications: current.medications.filter((_, i) => i !== index),
          }
    );
  };

  const queryError =
    createMutation.error ?? patientQuery.error ?? patientsQuery.error;

  return {
    patients: patientsQuery.data ?? [],
    patientId,
    setPatientId: selectPatient,
    patient,

    doctor,

    form,
    updateField,
    updateMedication,
    addMedication,
    removeMedication,

    clinic: patientQuery.data?.clinic ?? "",
    history: patientQuery.data?.history ?? [],
    saved,
    viewPrescription,

    isLoadingPatients: patientsQuery.isLoading,
    isLoadingPatient: patientQuery.isLoading,

    saving: createMutation.isPending,
    error: queryError ? getPrescriptionError(queryError) : "",

    createPrescription,
    resetPrescription,
  };
}
