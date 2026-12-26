import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { usePatientSearch } from "../../../admin/appointments/hooks/usePatientSearch";
import type { ApiPatient } from "../../../admin/appointments/services/appointmentService";
import { getPrescriptionError } from "../utils/prescriptionsUtils";

interface Props {
  patientId: string;
  onSelect: (id: string) => void;
  disabled: boolean;
  loadingPatient: boolean;
}

export default function PrescriptionPatientSearch({ patientId, onSelect, disabled, loadingPatient }: Props) {
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-results`;
  const hintId = `${id}-hint`;
  const list = useRef<HTMLUListElement>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const showResults = open && !disabled && !patientId && search.trim().length >= 2;
  const { patients, loading, error } = usePatientSearch(showResults ? search : "");
  const results = loading || error ? [] : patients;
  const activePatient = results[activeIndex];

  const selectPatient = (patient: ApiPatient) => {
    setSearch(`${patient.first_name} ${patient.last_name}`.trim());
    setOpen(false);
    onSelect(String(patient.id));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (showResults && activePatient) selectPatient(activePatient);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setOpen(true);
    if (!results.length) return;
    const next = !open ? 0 : (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
    setActiveIndex(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="rx-field rx-patient-search" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
      <label htmlFor={inputId}>Paciente</label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        value={search}
        disabled={disabled}
        maxLength={100}
        autoComplete="off"
        placeholder="Buscar por nombre o apellido…"
        aria-autocomplete="list"
        aria-expanded={showResults}
        aria-controls={showResults ? listId : undefined}
        aria-activedescendant={showResults && activePatient ? `${id}-patient-${activePatient.id}` : undefined}
        aria-describedby={hintId}
        onFocus={() => { if (!patientId) setOpen(true); }}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          setSearch(event.target.value);
          setActiveIndex(0);
          setOpen(true);
          if (patientId) onSelect("");
        }}
      />
      <small id={hintId} className="rx-patient-search__hint" role="status">
        {loadingPatient ? "Cargando datos del paciente…" : patientId ? "Paciente seleccionado." : "Escribe al menos 2 letras y selecciona una sugerencia."}
      </small>
      {showResults && (
        <div className="rx-patient-search__dropdown">
          {loading ? (
            <p role="status">Buscando pacientes…</p>
          ) : error ? (
            <p role="alert">{getPrescriptionError(error)}</p>
          ) : results.length === 0 ? (
            <p role="status">No se encontraron pacientes activos con ese nombre.</p>
          ) : null}
          <ul ref={list} id={listId} role="listbox" aria-label="Pacientes encontrados" aria-busy={loading}>
            {results.map((patient, index) => (
              <li key={patient.id} role="presentation">
                <button
                  id={`${id}-patient-${patient.id}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === activeIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectPatient(patient)}
                >
                  <strong>{patient.first_name} {patient.last_name}</strong>
                  <span>Expediente: {patient.record_clinical || "Sin número"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
