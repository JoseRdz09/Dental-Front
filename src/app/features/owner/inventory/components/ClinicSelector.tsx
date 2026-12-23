
import { useEffect, useRef, useState } from "react";
import { Building2, Check, ChevronDown } from "lucide-react";

import { useAuth } from "../../../auth/hooks/useAuth";
import "../css/ClinicSelector.css";

export function ClinicSelector() {
  const { activeClinic, availableClinics: clinics, setActiveClinic } = useAuth();

  const [open, setOpen] = useState(false);

  const selectorRef = useRef<HTMLDivElement>(null);

  // Cerrar al hacer clic fuera del selector
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        selectorRef.current &&
        !selectorRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Cerrar con Escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (!clinics || clinics.length <= 1) return null;

  const handleSelect = (clinicId: number) => {
    if (clinicId !== activeClinic?.id) {
      setActiveClinic(clinicId);
    }

    setOpen(false);
  };

  return (
    <div className="clinic-selector" ref={selectorRef}>
      <button
        type="button"
        className={`clinic-selector__trigger ${
          open ? "clinic-selector__trigger--open" : ""
        }`}
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Clínica activa: ${activeClinic?.name ?? "Seleccionar clínica"}`}
      >
        <div className="clinic-selector__icon">
          <Building2 size={19} strokeWidth={1.8} />
        </div>

        <div className="clinic-selector__content">
          <span className="clinic-selector__label">
            Clínica activa
          </span>

          <span className="clinic-selector__name">
            {activeClinic?.name ?? "Seleccionar clínica"}
          </span>
        </div>

        <ChevronDown
          className={`clinic-selector__chevron ${
            open ? "clinic-selector__chevron--open" : ""
          }`}
          size={18}
        />
      </button>

      {open && (
        <div
          className="clinic-selector__dropdown"
          role="listbox"
          aria-label="Seleccionar clínica"
        >
          <span className="clinic-selector__dropdown-title">
            Tus clínicas
          </span>

          <div className="clinic-selector__options">
            {clinics.map((clinic) => {
              const selected = clinic.id === activeClinic?.id;

              return (
                <button
                  key={clinic.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`clinic-selector__option ${
                    selected ? "clinic-selector__option--selected" : ""
                  }`}
                  onClick={() => handleSelect(clinic.id)}
                >
                  <span className="clinic-selector__option-icon">
                    <Building2 size={17} strokeWidth={1.8} />
                  </span>

                  <span className="clinic-selector__option-name">
                    {clinic.name}
                  </span>

                  {selected && (
                    <Check
                      className="clinic-selector__check"
                      size={17}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
