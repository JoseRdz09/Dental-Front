
import type { FormEvent } from "react";

import type { FieldChange } from "../types/prescriptionsTypes";

import {
  ITEM_FIELDS,
  ROUTES,
  MAX_ITEMS,
} from "../constants/prescriptionsConstants";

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
    updateItem,
    addItem,
    removeItem,
    history,
    saved,
    saving,
    error,
    createPrescription,
    resetPrescription,
  } = data;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void createPrescription();
  };

  const handleField =
    (name: "diagnosis" | "allergies" | "weight" | "instructions") =>
    (e: FieldChange) => {
      updateField(name, e.target.value);
    };

  return (
    <form className="rx-form" onSubmit={handleSubmit}>
      <h1>Nueva receta</h1>

      {/* Paciente */}
      <label className="rx-field">
        <span>Paciente</span>

        <select
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          disabled={saving}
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
        {/* Médico */}
        <h2>Médico que prescribe</h2>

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

        {/* Datos automáticos del médico */}
        <div className="rx-grid">
          <PrescriptionField
            label="Cédula profesional"
            value={doctor.doctor_license}
            readOnly
          />

          <PrescriptionField
            label="Institución del título"
            value={doctor.doctor_institution}
            readOnly
          />
        </div>

        {/* Consulta */}
        <h2>Consulta</h2>

        <PrescriptionField
          label="Diagnóstico"
          required
          maxLength={500}
          value={form.diagnosis}
          onChange={handleField("diagnosis")}
        />

        <div className="rx-grid">
          <PrescriptionField
            label="Alergias"
            value={form.allergies}
            onChange={handleField("allergies")}
          />

          <PrescriptionField
            label="Peso (kg)"
            type="number"
            step="0.01"
            min="0.5"
            max="500"
            value={form.weight}
            onChange={handleField("weight")}
          />
        </div>

        {/* Medicamentos */}
        <h2>Medicamentos</h2>

        {form.items.map((item) => (
          <div className="rx-item" key={item.key}>
            <div className="rx-grid">
              {ITEM_FIELDS.map(([name, label]) => (
                <PrescriptionField
                  key={name}
                  label={label}
                  required
                  value={item[name]}
                  onChange={(e) =>
                    updateItem(item.key, name, e.target.value)
                  }
                />
              ))}

              <label className="rx-field">
                <span>Vía</span>

                <select
                  value={item.route}
                  onChange={(e) =>
                    updateItem(item.key, "route", e.target.value)
                  }
                >
                  {ROUTES.map((route) => (
                    <option key={route} value={route}>
                      {route}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {form.items.length > 1 && (
              <button
                type="button"
                className="rx-link"
                onClick={() => removeItem(item.key)}
              >
                Quitar medicamento
              </button>
            )}
          </div>
        ))}

        {form.items.length < MAX_ITEMS && (
          <button
            type="button"
            className="rx-btn ghost"
            onClick={addItem}
          >
            Agregar medicamento
          </button>
        )}

        <PrescriptionField
          area
          label="Indicaciones generales"
          rows={3}
          maxLength={2000}
          value={form.instructions}
          onChange={handleField("instructions")}
        />
      </fieldset>

      {/* Errores */}
      {error && (
        <p className="rx-error" role="alert">
          {error}
        </p>
      )}

      {/* Acciones */}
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
            disabled={!patient || !doctorId || saving}
          >
            {saving ? "Generando…" : "Generar receta"}
          </button>
        )}
      </div>

      {/* Historial */}
      {history.length > 0 && (
        <>
          <h2>Recetas anteriores</h2>

          {history.map((r) => (
            <button
              type="button"
              key={r.id}
              className="rx-link rx-history"
              onClick={() => data && data.saved !== r && undefined}
            >
              {r.folio},{" "}
              {new Date(r.issued_at).toLocaleDateString("es-MX")}:{" "}
              {r.diagnosis}
            </button>
          ))}
        </>
      )}
    </form>
  );
}
