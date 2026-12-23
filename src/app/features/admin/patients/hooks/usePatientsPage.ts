import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { getPatient } from "../services/patientService";
import {
  usePatientDirectory,
  useCreatePatient,
  useUpdatePatient,
  useDeletePatient,
  patientKeys,
} from "./usePatients";
import type { Patient, PatientPayload } from "../types/patient";

type ModalState =
  | { mode: "create"; patient: null }
  | { mode: "view" | "edit"; patient: Patient };

const PER_PAGE = 11;
const DETAIL_STALE_TIME = 1000 * 60 * 2;

// Ignora acentos y mayúsculas.
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const showError = (err: unknown, fallback: string, id: string) =>
  toast.error(err instanceof Error ? err.message : fallback, { id });

export function usePatientsPage(clinicId?: number) {
  const queryClient = useQueryClient();
  const { data: patients = [], isLoading, isFetching, error, refetch } =
    usePatientDirectory(clinicId);

  const createMutation = useCreatePatient(clinicId);
  const updateMutation = useUpdatePatient();
  const deleteMutation = useDeletePatient();
  const saving =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [recordId, setRecordId] = useState<number | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    if (error) showError(error, "No se pudieron cargar los pacientes.", "patients-load-error");
  }, [error]);

  const filtered = useMemo(() => {
    const term = normalize(search);
    if (!term) return patients;
    return patients.filter((p) =>
      normalize(`${p.first_name} ${p.last_name}`).includes(term)
    );
  }, [patients, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  // Nunca quedarse en una página que ya no existe.
  const page = Math.min(currentPage, totalPages);

  function changeSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function openCreate() {
    requestRef.current++;
    setModal({ mode: "create", patient: null });
  }

  async function openPatient(id: number, mode: "view" | "edit") {
    const requestId = ++requestRef.current;
    try {
      const patient = await queryClient.fetchQuery({
        queryKey: patientKeys.detail(id),
        queryFn: () => getPatient(id),
        staleTime: DETAIL_STALE_TIME,
      });
      // Ignorar respuestas de solicitudes anteriores.
      if (requestId === requestRef.current) setModal({ mode, patient });
    } catch (err) {
      if (requestId === requestRef.current) {
        showError(err, "No se pudo consultar el paciente.", "patient-detail-error");
      }
    }
  }

  function openRecord(id: number) {
    requestRef.current++;
    setRecordId(id);
  }

  function closeModal() {
    if (saving) return;
    requestRef.current++;
    setModal(null);
  }

  async function save(payload: PatientPayload) {
    if (saving || !modal || modal.mode === "view") return;
    try {
      if (modal.mode === "create") {
        await createMutation.mutateAsync(payload);
        toast.success("Paciente registrado correctamente.");
        setCurrentPage(1);
      } else {
        await updateMutation.mutateAsync({ id: modal.patient.id, payload });
        toast.success("Paciente actualizado correctamente.");
      }
      setModal(null);
    } catch (err) {
      showError(err, "No se pudo guardar el paciente.", "patient-save-error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || saving) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success("Paciente eliminado correctamente.");
      setDeleteTarget(null);
    } catch (err) {
      showError(err, "No se pudo eliminar el paciente.", "patient-delete-error");
    }
  }

  return {
    total: patients.length,
    found: filtered.length,
    rows: filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE),
    page, totalPages, setCurrentPage,
    search, changeSearch,
    isLoading, isFetching, error,
    refresh: () => void refetch(),
    saving, modal, openCreate, openPatient, closeModal, save,
    deleteTarget, setDeleteTarget, confirmDelete,
    recordId, openRecord, closeRecord: () => setRecordId(null),
  };
}
