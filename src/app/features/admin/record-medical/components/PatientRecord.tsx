
import { createPortal } from "react-dom";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";
import usePatientRecord from "../hooks/usePatientRecord.ts";
import PatientRecordSheet from "../components/PatientRecordSheet.tsx";

interface PatientRecordProps {
  patientId: number;
  onClose: () => void;
  closeLabel?: string;
}

export default function PatientRecord({
  patientId,
  onClose,
  closeLabel = "Cerrar",
}: PatientRecordProps) {
  const { data, error, print } = usePatientRecord(patientId);

  return createPortal(
    <div
      className="exp-overlay admin-theme"
      role="dialog"
      aria-modal="true"
      aria-label="Expediente clínico"
    >
      <div className="exp-toolbar">
        <button type="button" onClick={onClose}>
          {closeLabel}
        </button>

        <button
          type="button"
          className="exp-primary"
          onClick={print}
          disabled={!data}
        >
          Imprimir o guardar PDF
        </button>
      </div>

      {error && (
        <p className="exp-message" role="alert">
          {error}
        </p>
      )}

      {!data && !error && (
        <LoadingScreen variant="section" label="Cargando historial clínico…" />
      )}

      {data && <PatientRecordSheet {...data} />}
    </div>,
    document.body
  );
}
