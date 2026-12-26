
import { useEffect, useRef, useState } from "react";
import { Plus, Building2, ChevronDown, Check, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";

import Treatments from "../components/Treatment";
import CreateTreatmentModal from "../components/CreateTreatmentModal";
import { useClinicTeam } from "../../clinical-team/hooks/useClinicTeam";
import { useTreatments } from "../hooks/useTreatments";

import "../css/TreatmentsPage.css";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

export default function TreatmentsPage() {
  const {
    clinics,
    clinicId,
    setClinicId,
    clinicsLoading,
    error: clinicsError,
    reload: reloadClinics,
  } = useClinicTeam();
  const treatmentList = useTreatments(clinicId ?? 0);
  const showEmptyCatalog =
    clinicId !== null &&
    !treatmentList.loading &&
    !treatmentList.fetching &&
    !treatmentList.error &&
    !treatmentList.searchTerm &&
    !treatmentList.isSearching &&
    treatmentList.pagination?.total === 0;

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isClinicMenuOpen, setIsClinicMenuOpen] = useState(false);

  const clinicSelectorRef = useRef<HTMLDivElement>(null);

  const selectedClinic = clinics.find(
    (clinic) => Number(clinic.id) === Number(clinicId)
  );

  // Cerrar dropdown al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!isClinicMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        clinicSelectorRef.current &&
        !clinicSelectorRef.current.contains(event.target as Node)
      ) {
        setIsClinicMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsClinicMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isClinicMenuOpen]);

  const handleClinicChange = (id: number) => {
    setIsCreateModalOpen(false);
    setClinicId(id);
    setIsClinicMenuOpen(false);
  };

  const header = (
    <div className="treatments__header">
      <div className="treatments__heading">
        <h1 className="treatments__title">
          <span className="treatments__title-primary">Trata</span>
          <span className="treatments__title-accent">mientos</span>
        </h1>

        <p className="treatments__description">
          Gestiona los tratamientos y precios de tu clínica.
        </p>
      </div>
    </div>
  );

  if (clinicsLoading || clinics.length === 0) {
    return (
      <div className="treatments-page">
        {header}
        {clinicsLoading ? (
          <div className="treatments-page__state">
            <LoadingScreen variant="section" />
          </div>
        ) : clinicsError ? (
          <div className="treatments-error" role="alert">
            <p>{clinicsError}</p>
            <button
              type="button"
              className="treatments-page__add-button"
              onClick={() => void reloadClinics()}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <section
            className="treatments__empty"
            aria-labelledby="treatments-empty-title"
          >
            <div className="treatments__empty-icon">
              <Building2 size={28} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 id="treatments-empty-title">Aún no tienes clínicas registradas</h2>
            <p>Registra una clínica para empezar a configurar sus tratamientos y precios.</p>
            <Link className="treatments-page__add-button" to="/clinics">
              Ir a Clínicas
            </Link>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="treatments-page">
      {header}
      
      <div className="treatments-page__toolbar">

        <div className="treatments-page__selector">
          <label className="treatments-page__label">
            Seleccionar clínica
          </label>

          <div
            className="clinic-dropdown"
            ref={clinicSelectorRef}
          >
            <button
              type="button"
              className={`clinic-dropdown__trigger ${
                isClinicMenuOpen ? "clinic-dropdown__trigger--open" : ""
              }`}
              onClick={() => setIsClinicMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isClinicMenuOpen}
            >
              <span className="clinic-dropdown__icon">
                <Building2 size={20} />
              </span>

              <span className="clinic-dropdown__selected">
                <span className="clinic-dropdown__selected-label">
                  Clínica seleccionada
                </span>

                <span className="clinic-dropdown__selected-name">
                  {selectedClinic?.name ?? "Selecciona una clínica"}
                </span>
              </span>

              <ChevronDown
                size={19}
                className={`clinic-dropdown__arrow ${
                  isClinicMenuOpen ? "clinic-dropdown__arrow--open" : ""
                }`}
              />
            </button>

            {isClinicMenuOpen && (
              <div
                className="clinic-dropdown__menu"
                role="listbox"
                aria-label="Lista de clínicas"
              >
                <div className="clinic-dropdown__menu-header">
                  <span>Mis clínicas</span>
                  <span className="clinic-dropdown__count">
                    {clinics.length}
                  </span>
                </div>

                <div className="clinic-dropdown__options">
                  {clinics.map((clinic) => {
                    const isSelected =
                      Number(clinic.id) === Number(clinicId);

                    return (
                      <button
                        key={clinic.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`clinic-dropdown__option ${
                          isSelected
                            ? "clinic-dropdown__option--selected"
                            : ""
                        }`}
                        onClick={() =>
                          handleClinicChange(Number(clinic.id))
                        }
                      >
                        <span className="clinic-dropdown__option-icon">
                          <Building2 size={18} />
                        </span>

                        <span className="clinic-dropdown__option-info">
                          <span className="clinic-dropdown__option-name">
                            {clinic.name}
                          </span>
                          <span className="clinic-dropdown__option-description">
                            Clínica dental
                          </span>
                        </span>

                        {isSelected && (
                          <Check
                            size={19}
                            className="clinic-dropdown__check"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {clinicId && !showEmptyCatalog && (
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="treatments-page__add-button"
          >
            <Plus size={18} />
            Nuevo tratamiento
          </button>
        )}
      </div>

      {showEmptyCatalog ? (
        <section
          className="treatments__empty"
          aria-labelledby="treatments-empty-title"
        >
          <div className="treatments__empty-icon">
            <Stethoscope size={28} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 id="treatments-empty-title">Esta clínica aún no tiene tratamientos</h2>
          <p>Agrega el primer tratamiento y define su duración y precio.</p>
          <button
            type="button"
            className="treatments-page__add-button"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus size={18} aria-hidden="true" />
            Agregar primer tratamiento
          </button>
        </section>
      ) : clinicId && (
        <div className="treatments-page__content">
          <Treatments key={clinicId} treatmentList={treatmentList} />
        </div>
      )}

      {isCreateModalOpen && clinicId && (
        <CreateTreatmentModal
          clinicId={clinicId}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
}
