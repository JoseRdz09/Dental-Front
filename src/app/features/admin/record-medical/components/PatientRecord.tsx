
import { createPortal } from "react-dom";
import usePatientRecord from "../hooks/usePatientRecord.ts";
import PatientRecordSheet from "../components/PatientRecordSheet.tsx";

interface PatientRecordProps {
  patientId: number;
  onClose: () => void;
}

export default function PatientRecord({
  patientId,
  onClose,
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
          Cerrar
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
        <p className="exp-message">Cargando expediente…</p>
      )}

      {data && <PatientRecordSheet {...data} />}
    </div>,
    document.body
  );
}
