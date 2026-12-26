import { useEffect, useId, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type { FieldChange, PrescriptionFormData } from "../types/prescriptionsTypes";
import PrescriptionField from "./PrescriptionField";
import PrescriptionPatientSearch from "./PrescriptionPatientSearch";
import type usePrescriptions from "../hooks/usePrescriptions";
import "../css/PrescriptionForm.css";

type Props = { data: ReturnType<typeof usePrescriptions> };
type FormTab = "details" | "medications" | "history";
const TABS: readonly [FormTab, string][] = [["details", "Consulta"], ["medications", "Medicamentos"], ["history", "Historial"]];

export default function PrescriptionForm({ data }: Props) {
  const { patientId, setPatientId, patient, doctor, form, updateField, updateMedication, addMedication,
    removeMedication, history, saved, saving, error, createPrescription, resetPrescription, viewPrescription } = data;
  const id = useId();
  const [tab, setTab] = useState<FormTab>("details");
  const [medicationPage, setMedicationPage] = useState(0);
  const printTitle = saved
    ? `Receta_${saved.folio}_${patient ? `${patient.first_name} ${patient.last_name}` : "Paciente"}`
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 180)
    : null;

  useEffect(() => {
    if (!printTitle) return;
    const previousTitle = document.title;
    document.title = printTitle;
    return () => { document.title = previousTitle; };
  }, [printTitle]);

  const values = saved ? {
    diagnosis: saved.diagnosis, allergies: saved.allergies ?? "", weight: String(saved.weight ?? ""),
    instructions: saved.instructions ?? "", medications: saved.medications,
  } : form;
  const currentMedication = Math.min(medicationPage, Math.max(0, values.medications.length - 1));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saved) return;
    const blank = values.medications.findIndex((medication) => !medication.trim());
    if (blank >= 0) {
      setTab("medications");
      setMedicationPage(blank);
      return;
    }
    const invalid = event.currentTarget.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:invalid, textarea:invalid");
    if (invalid) {
      const panel = invalid.closest<HTMLElement>("[data-rx-panel]");
      if (panel) setTab(panel.dataset.rxPanel as FormTab);
      requestAnimationFrame(() => invalid.reportValidity());
      return;
    }
    createPrescription();
  };

  const handleField = (name: keyof Omit<PrescriptionFormData, "medications">) =>
    (event: FieldChange) => updateField(name, event.target.value);

  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = event.key === "ArrowRight" ? (index + 1) % TABS.length
      : event.key === "ArrowLeft" ? (index + TABS.length - 1) % TABS.length
      : event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    setTab(TABS[next][0]);
    document.getElementById(`${id}-tab-${TABS[next][0]}`)?.focus();
  };

  return (
    <form className="rx-form" onSubmit={handleSubmit} noValidate>
      <h1>{saved ? "Receta médica (solo lectura)" : "Nueva receta"}</h1>
      <PrescriptionPatientSearch patientId={patientId} onSelect={(next) => {
        setPatientId(next); setTab("details"); setMedicationPage(0);
      }} disabled={saving || !!saved} loadingPatient={data.isLoadingPatient} />

      <div className="rx-form-tabs" role="tablist" aria-label="Secciones de la receta">
        {TABS.map(([value, label], index) => (
          <button key={value} id={`${id}-tab-${value}`} type="button" role="tab" aria-selected={tab === value}
            aria-controls={`${id}-panel-${value}`} tabIndex={tab === value ? 0 : -1}
            onKeyDown={(event) => handleTabKey(event, index)} onClick={() => setTab(value)}>
            {label}{value === "history" && history.length > 0 ? ` (${history.length})` : ""}
          </button>
        ))}
      </div>

      <div className="rx-form-content">
        <section id={`${id}-panel-details`} className="rx-panel" data-rx-panel="details" role="tabpanel" aria-labelledby={`${id}-tab-details`} hidden={tab !== "details"}>
          <details className="rx-doctor-details">
            <summary>{saved?.doctor_name || doctor.doctor_name || "Médico que prescribe"}</summary>
            <p>Cédula: {(saved?.doctor_license ?? doctor.doctor_license) || "Sin registrar"}</p>
            <p>{saved?.doctor_institution ?? doctor.doctor_institution}</p>
          </details>
          <fieldset disabled={!patient || saving || !!saved}>
            <PrescriptionField label="Diagnóstico" required maxLength={500} value={values.diagnosis} onChange={handleField("diagnosis")} />
            <div className="rx-grid">
              <PrescriptionField label="Alergias" value={values.allergies} onChange={handleField("allergies")} />
              <PrescriptionField label="Peso (kg)" type="number" step="0.01" min="0.5" max="500" value={values.weight} onChange={handleField("weight")} />
            </div>
            <PrescriptionField area label="Indicaciones generales" rows={3} maxLength={2000} value={values.instructions} onChange={handleField("instructions")} />
          </fieldset>
        </section>

        <section id={`${id}-panel-medications`} className="rx-panel" data-rx-panel="medications" role="tabpanel" aria-labelledby={`${id}-tab-medications`} hidden={tab !== "medications"}>
          <fieldset disabled={!patient || saving || !!saved}>
            <div className="rx-medications-heading">
              <h2>Medicamentos</h2>
              <span className="rx-medications-count">{values.medications.length} / 20</span>
            </div>
            <div className="rx-medication-card">
              <div className="rx-medication-card-header">
                <span>Medicamento {currentMedication + 1}</span>
                {!saved && values.medications.length > 1 && (
                  <button type="button" className="rx-medication-remove" onClick={() => removeMedication(currentMedication)} aria-label={`Eliminar medicamento ${currentMedication + 1}`}>Eliminar</button>
                )}
              </div>
              <PrescriptionField area label="Nombre, dosis, frecuencia y duración" required rows={5} maxLength={2000}
                value={values.medications[currentMedication] ?? ""} onChange={(event) => updateMedication(currentMedication, event.target.value)} />
            </div>
            {!saved && (
              <button type="button" className="rx-add-medication" onClick={() => {
                setMedicationPage(form.medications.length); addMedication();
              }} disabled={form.medications.length >= 20}>+ Agregar otro medicamento</button>
            )}
          </fieldset>
          <nav className="rx-medication-pagination" aria-label="Navegar medicamentos">
            <button type="button" className="rx-btn ghost" disabled={currentMedication === 0} onClick={() => setMedicationPage(currentMedication - 1)}>Anterior</button>
            <span role="status">{currentMedication + 1} / {values.medications.length}</span>
            <button type="button" className="rx-btn ghost" disabled={currentMedication >= values.medications.length - 1} onClick={() => setMedicationPage(currentMedication + 1)}>Siguiente</button>
          </nav>
        </section>

        <section id={`${id}-panel-history`} className="rx-panel" role="tabpanel" aria-labelledby={`${id}-tab-history`} hidden={tab !== "history"}>
          <label className="rx-field">
            <span>Recetas anteriores del paciente</span>
            <select value={saved && history.some((item) => item.id === saved.id) ? String(saved.id) : ""} disabled={saving || history.length === 0} onChange={(event) => {
              const prescription = history.find((item) => String(item.id) === event.target.value);
              if (prescription) { viewPrescription(prescription); setMedicationPage(0); setTab("details"); }
            }}>
              <option value="">{history.length ? "Selecciona una receta" : "Sin recetas anteriores"}</option>
              {history.map((item) => <option key={item.id} value={item.id}>{item.folio} · {new Date(item.issued_at).toLocaleDateString("es-MX")} · {item.diagnosis}</option>)}
            </select>
          </label>
        </section>
      </div>

      {error && <p className="rx-error" role="alert">{error}</p>}
      <div className="rx-actions">
        {saved ? <>
          <button type="button" className="rx-btn" onClick={() => window.print()}>Imprimir o guardar PDF</button>
          <button type="button" className="rx-btn ghost" onClick={() => { resetPrescription(); setTab("details"); setMedicationPage(0); }}>Nueva receta</button>
        </> : <button type="submit" className="rx-btn" disabled={!patient || !doctor.doctor_name || !form.diagnosis.trim() || !form.medications.some((medication) => medication.trim()) || saving}>
          {saving ? "Generando…" : "Generar receta"}
        </button>}
      </div>
    </form>
  );
}
