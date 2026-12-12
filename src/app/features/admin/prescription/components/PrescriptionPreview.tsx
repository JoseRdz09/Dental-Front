
import type {
  Patient,
  PrescriptionDraft,
  Prescription,
} from "../types/prescriptionsTypes";

import { calculateAge } from "../utils/prescriptionsUtils";

import "../css/PrescriptionPreview.css";

type Props = {
  clinic: string;
  patient: Patient | null;
  saved: Prescription | null;
  view: PrescriptionDraft;
};

export default function PrescriptionPreview({
  clinic,
  patient,
  saved,
  view,
}: Props) {
  const issuedAt = saved?.issued_at || Date.now();

  const medications = Array.isArray(view.medications)
    ? view.medications.filter((medication) => medication.trim())
    : [];

  return (
    <article className="rx-sheet">
      {/* ENCABEZADO */}
      <header>
        <div>
          <h2>{clinic || "Clínica"}</h2>

          <p>
            <strong>
              {view.doctor_name || "Nombre del médico"}
            </strong>
          </p>

          <p>
            Cédula profesional: {view.doctor_license || "No especificada"}
          </p>

          <p>{view.doctor_institution || ""}</p>
        </div>

        <div className="rx-folio">
          <p>{saved ? saved.folio : "Borrador"}</p>

          <p>
            {new Date(issuedAt).toLocaleDateString("es-MX", {
              dateStyle: "long",
            })}
          </p>
        </div>
      </header>

      {/* INFORMACIÓN DEL PACIENTE */}
      <section className="rx-patient">
        <p>
          <b>Paciente:</b>{" "}
          {patient
            ? `${patient.first_name} ${patient.last_name}`
            : ""}
        </p>

        <p>
          <b>Expediente:</b>{" "}
          {patient?.record_clinical || ""}
        </p>

        <p>
          <b>Edad:</b>{" "}
          {patient ? calculateAge(patient.birth_date) : ""}
        </p>

        <p>
          <b>Sexo:</b> {patient?.gender || ""}
        </p>

        <p>
          <b>Peso:</b>{" "}
          {view.weight ? `${Number(view.weight)} kg` : ""}
        </p>

        <p>
          <b>Alergias:</b>{" "}
          {view.allergies || "No especificadas"}
        </p>
      </section>

      {/* DIAGNÓSTICO */}
      <p className="rx-diagnosis">
        <b>Diagnóstico:</b>{" "}
        {view.diagnosis || "Sin diagnóstico registrado"}
      </p>

      {/* SÍMBOLO DE RECETA */}
      <div className="rx-symbol" aria-hidden="true">
        ℞
      </div>

      {/* MEDICAMENTOS */}
      <section className="rx-prescribed-medications">
        {medications.length > 0 ? (
          <div className="rx-medications-list">
            {medications.map((medication, index) => (
              <div
                className="rx-medication-item"
                key={`${index}-${medication}`}
              >
                <span className="rx-medication-number">
                  {index + 1}.
                </span>

                <p className="rx-medication-text">
                  {medication}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="rx-empty-medications">
            Sin medicamentos registrados.
          </p>
        )}
      </section>

      {/* INDICACIONES GENERALES */}
      {view.instructions?.trim() && (
        <p className="rx-notes">
          <b>Indicaciones generales:</b>
          <span>{view.instructions}</span>
        </p>
      )}

      {/* FIRMA */}
      <footer>Firma del médico</footer>
    </article>
  );
}
