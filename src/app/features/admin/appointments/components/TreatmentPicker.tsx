import { useId, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import type { ApiAppointmentOptions } from "../services/appointmentService";
import { formatCurrency } from "../utils/appointmentForm";

const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

interface Props {
  treatments: ApiAppointmentOptions["treatments"];
  disabled: boolean;
  onAdd: (id: string) => void;
}

export default function TreatmentPicker({ treatments, disabled, onAdd }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const results = useRef<HTMLDivElement>(null);
  const term = normalize(search);
  const matches = !open ? [] : treatments.filter(t => normalize(t.name).includes(term));

  function showResults() {
    if (open) return;
    setOpen(true);
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: "nearest" }));
  }

  return (
    <div className="visit-picker"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          input.current?.focus();
          setOpen(false);
        }
      }}>
      <label className="appt-field">
        Agregar tratamiento
        <span className="visit-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" ref={input} autoComplete="off" value={search}
            placeholder={treatments.length ? "Buscar tratamiento" : "Sin tratamientos disponibles"}
            disabled={disabled || !treatments.length}
            aria-controls={id}
            onFocus={showResults}
            onClick={showResults}
            onChange={event => { setSearch(event.target.value); setOpen(true); }}
            onKeyDown={event => {
              if (event.key === "Enter" || event.key === "ArrowDown") {
                event.preventDefault();
                if (open) results.current?.querySelector("button")?.focus();
                else showResults();
              }
            }}
          />
        </span>
      </label>
      <div ref={results} id={id} className="visit-results" hidden={!open}>
        {open && matches.length === 0 && <p role="status">Sin coincidencias. Prueba con otro nombre.</p>}
        {matches.map(t => (
          <button type="button" key={t.id} disabled={disabled}
            aria-label={`Agregar ${t.name} por ${formatCurrency(Number(t.price))}`}
            onMouseDown={event => event.preventDefault()}
            onClick={() => {
              onAdd(String(t.id));
              setSearch("");
              input.current?.focus();
              setOpen(false);
            }}>
            <span>{t.name}</span>
            <strong>{formatCurrency(Number(t.price))}</strong>
            <Plus size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
