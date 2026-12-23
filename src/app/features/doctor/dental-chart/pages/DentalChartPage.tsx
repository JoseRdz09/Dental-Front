import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../../auth/hooks/useAuth";
import DentalChartEditor from "../components/DentalChartEditor";
import DentalChartPatientPicker from "../components/DentalChartPatientPicker";
import { odontogramOptions } from "../hooks/useOdontogram";
import "../css/DentalChart.css";

function DentalChartRecord({ userId, patientId }: { userId: number; patientId: number }) {
  const record = useQuery(odontogramOptions(userId, patientId));

  if (!record.data) {
    return (
      <section className="dc-card dc-message">
        <h1>Odontograma digital</h1>
        {record.isError ? (
          <>
            <p role="alert">No se pudo cargar el odontograma del paciente.</p>
            <button type="button" disabled={record.isFetching} onClick={() => void record.refetch()}>Reintentar</button>
          </>
        ) : <p role="status">Cargando odontograma…</p>}
      </section>
    );
  }

  return (
    <DentalChartEditor
      userId={userId}
      record={record.data}
      reload={async () => {
        await record.refetch({ throwOnError: true });
      }}
    />
  );
}

export default function DentalChartPage({ pickerPath, backTo }: { pickerPath?: string; backTo?: string }) {
  const { patientId } = useParams();
  const { user } = useAuth();
  const id = /^[1-9]\d*$/.test(patientId ?? "") ? Number(patientId) : 0;
  const validId = id > 0 && Number.isSafeInteger(id);

  return (
    <div className="dc-page dc-page--embedded admin-theme">
      <div className="dc-container">
        {pickerPath && patientId === undefined ? (
          <DentalChartPatientPicker path={pickerPath} />
        ) : (
          <>
            <Link className="dc-back" to={pickerPath ?? backTo ?? "/patients"}>
              <ArrowLeft size={17} aria-hidden="true" /> {pickerPath ? "Elegir otro paciente" : "Volver a pacientes"}
            </Link>
            {!validId ? (
              <section className="dc-card dc-message">
                <h1>Odontograma digital</h1>
                <p role="alert">El identificador del paciente no es válido.</p>
              </section>
            ) : user && <DentalChartRecord key={`${user.id}:${id}`} userId={user.id} patientId={id} />}
          </>
        )}
      </div>
    </div>
  );
}
