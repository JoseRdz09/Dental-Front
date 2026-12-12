import type { FormEvent } from "react";

import type {
  FieldChange,
  PrescriptionFormData,
} from "../types/prescriptionsTypes";

import "../css/PrescriptionForm.css";

import PrescriptionField from "./PrescriptionField";
import usePrescriptions from "../hooks/usePrescriptions";

type Props = {
  data: ReturnType<typeof usePrescriptions>;
};

export default function PrescriptionForm({ data }: Props) {
  const {
    patients,
    patientId,
    setPatientId,
    patient,
    dentists,
    doctorId,
    selectDoctor,
    doctor,
    form,
    updateField,
    updateMedication,
    addMedication,
    removeMedication,
    history,
    saved,
    saving,
    error,
    createPrescription,
    resetPrescription,
    viewPrescription,
  } = data;

  // Si hay una receta seleccionada se muestran sus datos; si no, la captura actual
  const values = {
    license: saved ? saved.doctor_license : doctor.doctor_license,
    institution: saved ? saved.doctor_institution : doctor.doctor_institution,
    diagnosis: saved ? saved.diagnosis : form.diagnosis,
    allergies: saved ? (saved.allergies ?? "") : form.allergies,
    weight: saved ? String(saved.weight ?? "") : form.weight,
    instructions: saved ? (saved.instructions ?? "") : form.instructions,
    medications: saved ? saved.medications : form.medications,
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!saved) createPrescription();
  };

  const handleField =
    (name: keyof Omit<PrescriptionFormData, "medications">) =>
    (e: FieldChange) => {
      updateField(name, e.target.value);
    };

  return (
    <form className="rx-form" onSubmit={handleSubmit}>
      <h1>{saved ? "Receta médica (solo lectura)" : "Nueva receta"}</h1>

      {/* PACIENTE */}
      <label className="rx-field">
        <span>Paciente</span>

        <select
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          disabled={saving || !!saved}
        >
          <option value="">Selecciona un paciente</option>

          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.first_name} {p.last_name} ({p.record_clinical})
            </option>
          ))}
        </select>
      </label>

      <fieldset disabled={!patient || saving || !!saved}>
        {/* MÉDICO */}
        <h2>Médico que prescribe</h2>

        {saved ? (
          // Nombre guardado en la receta, aunque el doctor ya no esté activo
          <PrescriptionField label="Doctor" value={saved.doctor_name} readOnly />
        ) : (
          <label className="rx-field">
            <span>Doctor</span>

            <select
              required
              value={doctorId}
              onChange={(e) => selectDoctor(e.target.value)}
            >
              <option value="">
                {patient && dentists.length === 0
                  ? "No hay dentistas activos"
                  : "Selecciona un doctor"}
              </option>

              {dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* DATOS DEL MÉDICO */}
        <div className="rx-grid">
          <PrescriptionField
            label="Cédula profesional"
            value={values.license}
            readOnly
          />

          <PrescriptionField
            label="Institución del título"
            value={values.institution}
            readOnly
          />
        </div>

        {/* CONSULTA */}
        <h2>Consulta</h2>

        <PrescriptionField
          label="Diagnóstico"
          required
          maxLength={500}
          value={values.diagnosis}
          onChange={handleField("diagnosis")}
        />

        <div className="rx-grid">
          <PrescriptionField
            label="Alergias"
            value={values.allergies}
            onChange={handleField("allergies")}
          />

          <PrescriptionField
            label="Peso (kg)"
            type="number"
            step="0.01"
            min="0.5"
            max="500"
            value={values.weight}
            onChange={handleField("weight")}
          />
        </div>

        {/* MEDICAMENTOS */}
        <div className="rx-medications-section">
          <div className="rx-medications-heading">
            <div>
              <h2>Medicamentos</h2>
              {!saved && <p>Agrega cada medicamento por separado.</p>}
            </div>

            <span className="rx-medications-count">
              {values.medications.length}{" "}
              {values.medications.length === 1
                ? "medicamento"
                : "medicamentos"}
            </span>
          </div>

          <div className="rx-medications-list">
            {values.medications.map((medication, index) => (
              <div className="rx-medication-card" key={index}>
                <div className="rx-medication-card-header">
                  <span>Medicamento {index + 1}</span>

                  {!saved && values.medications.length > 1 && (
                    <button
                      type="button"
                      className="rx-medication-remove"
                      onClick={() => removeMedication(index)}
                      aria-label={`Eliminar medicamento ${index + 1}`}
                    >
                      Eliminar
                    </button>
                  )}
                </div>

                <PrescriptionField
                  area
                  label="Nombre del medicamento e indicaciones"
                  required
                  rows={4}
                  maxLength={2000}
                  value={medication}
                  onChange={(e) => updateMedication(index, e.target.value)}
                />

                {!saved && (
                  <p className="rx-medication-help">
                    Puedes escribir libremente el nombre, dosis, frecuencia,
                    duración y cualquier indicación.
                  </p>
                )}
              </div>
            ))}
          </div>

          {!saved && (
            <button
              type="button"
              className="rx-add-medication"
              onClick={addMedication}
              disabled={form.medications.length >= 20}
            >
              <span aria-hidden="true">+</span>
              Agregar otro medicamento
            </button>
          )}
        </div>

        {/* INDICACIONES GENERALES */}
        <PrescriptionField
          area
          label="Indicaciones generales"
          rows={3}
          maxLength={2000}
          value={values.instructions}
          onChange={handleField("instructions")}
        />
      </fieldset>

      {/* ERRORES */}
      {error && (
        <p className="rx-error" role="alert">
          {error}
        </p>
      )}

      {/* ACCIONES */}
      <div className="rx-actions">
        {saved ? (
          <>
            <button
              type="button"
              className="rx-btn"
              onClick={() => window.print()}
            >
              Imprimir o guardar PDF
            </button>

            <button
              type="button"
              className="rx-btn ghost"
              onClick={resetPrescription}
            >
              Nueva receta
            </button>
          </>
        ) : (
          <button
            type="submit"
            className="rx-btn"
            disabled={
              !patient ||
              !doctorId ||
              !form.diagnosis.trim() ||
              !form.medications.some((medication) => medication.trim()) ||
              saving
            }
          >
            {saving ? "Generando…" : "Generar receta"}
          </button>
        )}
      </div>

      {/* HISTORIAL */}
      {history.length > 0 && (
        <>
          <h2>Recetas anteriores</h2>

          <div className="rx-history-list">
            {history.map((r) => (
              <button
                type="button"
                key={r.id}
                className="rx-link rx-history"
                aria-current={saved?.id === r.id}
                disabled={saving}
                onClick={() => viewPrescription(r)}
              >
                {r.folio},{" "}
                {new Date(r.issued_at).toLocaleDateString("es-MX")}:{" "}
                {r.diagnosis}
              </button>
            ))}
          </div>
        </>
      )}
    </form>
  );
}