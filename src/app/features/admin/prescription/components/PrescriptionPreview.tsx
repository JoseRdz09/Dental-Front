
import type {
  Patient,
  PrescriptionDraft,
  Prescription,
} from "../types/prescriptionsTypes";

import { calculateAge } from "../utils/prescriptionsUtils";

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

  return (
    <article className="rx-sheet">
      <header>
        <div>
          <h2>{clinic || "Clínica"}</h2>

          <p>
            <strong>
              {view.doctor_name || "Nombre del médico"}
            </strong>
          </p>

          <p>
            Cédula profesional: {view.doctor_license}
          </p>

          <p>{view.doctor_institution}</p>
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

      <section className="rx-patient">
        <p>
          <b>Paciente:</b>{" "}
          {patient &&
            `${patient.first_name} ${patient.last_name}`}
        </p>

        <p>
          <b>Expediente:</b> {patient?.record_clinical}
        </p>

        <p>
          <b>Edad:</b>{" "}
          {patient && calculateAge(patient.birth_date)}
        </p>

        <p>
          <b>Sexo:</b> {patient?.gender}
        </p>

        <p>
          <b>Peso:</b>{" "}
          {view.weight ? `${Number(view.weight)} kg` : ""}
        </p>

        <p>
          <b>Alergias:</b> {view.allergies}
        </p>
      </section>

      <p>
        <b>Diagnóstico:</b> {view.diagnosis}
      </p>

      <div className="rx-symbol" aria-hidden="true">
        ℞
      </div>

      <ol>
        {view.items
          .filter((item) => item.medication)
          .map((item, index) => (
            <li key={item.id ?? item.key ?? index}>
              <strong>{item.medication}</strong>{" "}
              {item.presentation}

              <p>
                {item.dose}, vía {item.route.toLowerCase()},{" "}
                {item.frequency}, durante {item.duration}.
              </p>
            </li>
          ))}
      </ol>

      {view.instructions && (
        <p className="rx-notes">
          <b>Indicaciones:</b> {view.instructions}
        </p>
      )}

      <footer>Firma del médico</footer>
    </article>
  );
}
