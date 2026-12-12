
import { useCallback, useEffect, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type {
  Dentist,
  Doctor,
  Patient,
  Prescription,
  PrescriptionDraft,
  PrescriptionFormData,
  ItemName,
} from "../types/prescriptionsTypes";

import {
  createEmptyForm,
  EMPTY_DOCTOR,
  createEmptyItem,
  MAX_ITEMS,
} from "../constants/prescriptionsConstants";

import { prescriptionsService } from "../services/prescriptionService";
import { getPrescriptionError } from "../utils/prescriptionsUtils";

// Claves de caché
const prescriptionKeys = {
  all: ["prescriptions"] as const,

  patients: () =>
    [...prescriptionKeys.all, "patients"] as const,

  patientContext: (patientId: string) =>
    [...prescriptionKeys.all, "patient", patientId] as const,
};

export default function usePrescriptions() {
  const queryClient = useQueryClient();

  // ------------------------------------
  // ESTADOS LOCALES
  // ------------------------------------

  const [patientId, setPatientId] = useState("");

  const [doctorId, setDoctorId] = useState("");
  const [doctor, setDoctor] = useState<Doctor>(EMPTY_DOCTOR);

  const [form, setForm] = useState<PrescriptionFormData>(
    createEmptyForm
  );

  const [saved, setSaved] = useState<Prescription | null>(null);

  // ------------------------------------
  // CONSULTAR PACIENTES
  // ------------------------------------

  const patientsQuery = useQuery({
    queryKey: prescriptionKeys.patients(),

    queryFn: prescriptionsService.getPatients,
  });

  const patients = patientsQuery.data ?? [];

  // ------------------------------------
  // CONSULTAR PACIENTE, DENTISTAS E
  // HISTORIAL DE RECETAS
  // ------------------------------------

  const patientQuery = useQuery({
    queryKey: prescriptionKeys.patientContext(patientId),

    queryFn: () =>
      prescriptionsService.getPatientContext(patientId),

    enabled: !!patientId,
  });

  const patient = patientQuery.data?.patient ?? null;

  const dentists: Dentist[] =
    patientQuery.data?.dentists ?? [];

  const history: Prescription[] =
    patientQuery.data?.history ?? [];

  const clinic = patientQuery.data?.clinic ?? "";

  // ------------------------------------
  // REINICIAR FORMULARIO AL CAMBIAR
  // DE PACIENTE
  // ------------------------------------

  useEffect(() => {
    setDoctorId("");
    setDoctor(EMPTY_DOCTOR);
    setForm(createEmptyForm());
    setSaved(null);
  }, [patientId]);

  // ------------------------------------
  // ACTUALIZAR CAMPOS GENERALES
  // ------------------------------------

  const updateField = useCallback(
    (
      name: keyof Omit<PrescriptionFormData, "items">,
      value: string
    ) => {
      setForm((current) => ({
        ...current,
        [name]: value,
      }));
    },
    []
  );

  // ------------------------------------
  // SELECCIONAR DENTISTA
  // ------------------------------------

  const selectDoctor = useCallback(
    (selectedId: string) => {
      setDoctorId(selectedId);

      const selected = dentists.find(
        (dentist) => dentist.id === Number(selectedId)
      );

      if (!selected) {
        setDoctor(EMPTY_DOCTOR);
        return;
      }

      setDoctor({
        doctor_name: selected.name,
        doctor_license: selected.professional_license ?? "",
        doctor_institution: selected.institution ?? "",
      });
    },
    [dentists]
  );

  // ------------------------------------
  // ACTUALIZAR MEDICAMENTOS
  // ------------------------------------

  const updateItem = useCallback(
    (key: string, name: ItemName, value: string) => {
      setForm((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.key === key
            ? { ...item, [name]: value }
            : item
        ),
      }));
    },
    []
  );

  // ------------------------------------
  // AGREGAR MEDICAMENTO
  // ------------------------------------

  const addItem = useCallback(() => {
    setForm((current) => {
      if (current.items.length >= MAX_ITEMS) {
        return current;
      }

      return {
        ...current,
        items: [...current.items, createEmptyItem()],
      };
    });
  }, []);

  // ------------------------------------
  // ELIMINAR MEDICAMENTO
  // ------------------------------------

  const removeItem = useCallback((key: string) => {
    setForm((current) => ({
      ...current,
      items: current.items.filter(
        (item) => item.key !== key
      ),
    }));
  }, []);

  // ------------------------------------
  // MUTATION: GENERAR RECETA
  // ------------------------------------

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!patient || !doctorId) {
        throw new Error("Selecciona un paciente y un doctor.");
      }

      const payload: PrescriptionDraft = {
        ...doctor,
        ...form,
        weight: form.weight || null,
        items: form.items.map(({ key, ...item }) => item),
      };

      return prescriptionsService.create(
        patient.id,
        Number(doctorId),
        payload
      );
    },

    onSuccess: (prescription) => {
      setSaved(prescription);

      // Actualizar el historial en caché
      queryClient.setQueryData(
        prescriptionKeys.patientContext(patientId),
        (current: Awaited<
          ReturnType<typeof prescriptionsService.getPatientContext>
        > | undefined) => {
          if (!current) return current;

          return {
            ...current,
            history: [
              prescription,
              ...current.history.filter(
                (item) => item.id !== prescription.id
              ),
            ],
          };
        }
      );
    },
  });

  // ------------------------------------
  // GENERAR RECETA
  // ------------------------------------

  const createPrescription = useCallback(async () => {
    if (
      !patient ||
      !doctorId ||
      createMutation.isPending ||
      saved
    ) {
      return;
    }

    await createMutation.mutateAsync();
  }, [
    patient,
    doctorId,
    doctor,
    form,
    saved,
    createMutation.mutateAsync,
    createMutation.isPending,
  ]);

  // ------------------------------------
  // VISUALIZAR RECETA DEL HISTORIAL
  // ------------------------------------

  const viewPrescription = useCallback(
    (prescription: Prescription) => {
      setSaved(prescription);
    },
    []
  );

  // ------------------------------------
  // NUEVA RECETA
  // ------------------------------------

  const resetPrescription = useCallback(() => {
    setSaved(null);
    setDoctorId("");
    setDoctor(EMPTY_DOCTOR);
    setForm(createEmptyForm());
    createMutation.reset();
  }, [createMutation.reset]);

  // ------------------------------------
  // ERRORES
  // ------------------------------------

  const error =
    createMutation.error
      ? getPrescriptionError(createMutation.error)
      : patientQuery.error
        ? getPrescriptionError(patientQuery.error)
        : patientsQuery.error
          ? getPrescriptionError(patientsQuery.error)
          : "";

  // ------------------------------------
  // RETORNO DEL HOOK
  // ------------------------------------

  return {
    // Pacientes
    patients,
    patientId,
    setPatientId,
    patient,

    // Médicos
    dentists,
    doctorId,
    selectDoctor,
    doctor,

    // Formulario
    form,
    updateField,
    updateItem,
    addItem,
    removeItem,

    // Clínica e historial
    clinic,
    history,
    saved,
    viewPrescription,

    // Estados de consultas
    isLoadingPatients: patientsQuery.isLoading,
    isLoadingPatient: patientQuery.isLoading,

    // Estados de mutación
    saving: createMutation.isPending,

    // Errores
    error,

    // Acciones
    createPrescription,
    resetPrescription,
  };
}
