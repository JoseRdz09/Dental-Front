import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, ClipboardList, FileText, X } from "lucide-react";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";
import type { Patient } from "../../../admin/patients/types/patient";
import PatientTreatmentFollowup from "./PatientTreatmentFollowup";
import "../css/PatientClinicalRecord.css";

const PatientRecord = lazy(() => import("../../../admin/record-medical/components/PatientRecord"));

type ClinicalView = "options" | "history" | "followup";

export default function PatientClinicalRecordDialog({ patient, onClose, initialView = "options" }: {
  patient: Patient;
  onClose: () => void;
  initialView?: "options" | "followup";
}) {
  const [view, setView] = useState<ClinicalView>(initialView);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (view === "history") return;
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    title.current?.focus();
  }, [view]);

  const options = () => setView("options");

  if (view === "history") {
    return (
      <Suspense fallback={<LoadingScreen variant="overlay" label="Abriendo historial clínico…" />}>
        <PatientRecord patientId={patient.id} onClose={options} closeLabel="Volver a opciones" />
      </Suspense>
    );
  }

  return (
    <dialog ref={dialog} className="clinical-record admin-theme" aria-labelledby={titleId} onClose={onClose}>
      <header className="clinical-record__header">
        <div className="clinical-record__bar">
          {view === "followup" && initialView === "options" && (
            <button className="clinical-record__back" type="button" onClick={options}>
              <ArrowLeft size={17} aria-hidden="true" /> Opciones
            </button>
          )}
          <form method="dialog">
            <button className="clinical-record__close" type="submit" aria-label={view === "followup" ? "Cerrar seguimiento" : "Cerrar expediente"}>
              <X size={20} aria-hidden="true" />
            </button>
          </form>
        </div>
        <h2 id={titleId} ref={title} tabIndex={-1}>
          {view === "options" ? "Expediente del paciente" : "Seguimiento de tratamientos"}
        </h2>
        <p>{patient.first_name} {patient.last_name}{patient.record_clinical && ` · ${patient.record_clinical}`}</p>
      </header>
      {view === "options" ? (
        <div className="clinical-record__options">
          <button type="button" onClick={() => setView("history")}>
            <span className="clinical-record__icon"><FileText size={22} aria-hidden="true" /></span>
            <span><strong>Historial clínico general</strong><small>Datos del paciente, citas, conceptos y pagos.</small></span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setView("followup")}>
            <span className="clinical-record__icon"><ClipboardList size={22} aria-hidden="true" /></span>
            <span><strong>Seguimiento de tratamientos</strong><small>Tratamientos realizados y próximo tratamiento.</small></span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      ) : <PatientTreatmentFollowup patientId={patient.id} />}
    </dialog>
  );
}
