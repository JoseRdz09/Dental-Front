
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Plus } from "lucide-react";

import { useClinic, MY_CLINICS_QUERY_KEY } from "../hooks/useClinic";
import { useReloadClinicTeam } from "../../clinical-team/hooks/useClinicTeam";

import "../css/ClinicsOrganizations.css";

import EditClinicModal from "../components/EditClinicModal";
import CreateClinicModal from "../components/CreateClinicModal";

import type { Clinic } from "../types/clinic";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";
import { useAuth } from "../../../auth/hooks/useAuth";
import { usePlanAccess } from "../../../plan-access/hooks/usePlanAccess";
import { ClinicPlanSelection } from "./ClinicPlanSelection";

export default function ClinicsOrganizations() {
  const queryClient = useQueryClient();
  const reloadClinicTeam = useReloadClinicTeam();
  const { user, activeOrganization } = useAuth();
  const access = usePlanAccess();
  const subscriptionActive = access.data?.subscription_active === true;
  const organizationClinics = user?.clinics.filter((clinic) => clinic.organization_id === activeOrganization?.id) ?? [];
  const suspendedClinics = organizationClinics.filter((clinic) => clinic.plan_suspended && !clinic.admin_suspended);
  const adminSuspendedClinics = organizationClinics.filter((clinic) => clinic.admin_suspended);
  const selectedClinic = organizationClinics.find((clinic) => clinic.id === access.data?.clinic_selection?.selected_clinic_id);
  const selectionAvailable = Boolean(access.data?.clinic_selection?.options.length);

  const {
    clinics,
    loading,
    error,
  } = useClinic(subscriptionActive);
  const showEmptyState = !loading && !error && clinics.length === 0;
  const contentRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ columns: 1, rows: 1 });
  const [page, setPage] = useState(0);
  const pageSize = layout.columns * layout.rows;
  const pageCount = Math.max(1, Math.ceil(clinics.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const firstClinic = currentPage * pageSize;
  const visibleClinics = clinics.slice(firstClinic, firstClinic + pageSize);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const columns = width >= 960 ? 3 : width >= 620 ? 2 : 1;
      const cardHeight = columns === 1 && width < 400 ? 360 : 260;
      const rows = Math.max(1, Math.min(2, Math.floor((height + 12) / (cardHeight + 12))));
      setLayout((previous) => previous.columns === columns && previous.rows === rows
        ? previous
        : { columns, rows });
    });

    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const [editingClinic, setEditingClinic] =
    useState<Clinic | null>(null);

  const [creatingClinic, setCreatingClinic] =
    useState(false);

  // Actualizar la caché cuando se crea una clínica.
  const handleClinicCreated = (createdClinic: Clinic) => {
    queryClient.setQueryData<Clinic[]>(
      MY_CLINICS_QUERY_KEY,
      (previous = []) => {
        const exists = previous.some(
          (clinic) => clinic.id === createdClinic.id
        );

        if (exists) {
          return previous.map((clinic) =>
            clinic.id === createdClinic.id
              ? createdClinic
              : clinic
          );
        }

        return [...previous, createdClinic];
      }
    );

    void reloadClinicTeam();
    setCreatingClinic(false);
    const existingIndex = clinics.findIndex((clinic) => clinic.id === createdClinic.id);
    setPage(Math.floor((existingIndex === -1 ? clinics.length : existingIndex) / pageSize));
  };

  // Actualizar la caché cuando se edita una clínica.
  const handleClinicUpdated = (updatedClinic: Clinic) => {
    queryClient.setQueryData<Clinic[]>(
      MY_CLINICS_QUERY_KEY,
      (previous = []) =>
        previous.map((clinic) =>
          clinic.id === updatedClinic.id
            ? updatedClinic
            : clinic
        )
    );

    void reloadClinicTeam();
    setEditingClinic(null);
  };

  // Actualizar la caché cuando se elimina una clínica.
  const handleClinicDeleted = (clinicId: number) => {
    const id = Number(clinicId);

    queryClient.setQueryData<Clinic[]>(
      MY_CLINICS_QUERY_KEY,
      (previous = []) =>
        previous.filter(
          (clinic) => Number(clinic.id) !== id
        )
    );

    void reloadClinicTeam();
    setEditingClinic(null);
  };

  return (
    <section className="clinics-organizations">
      <header className="clinics-header">
        <div className="clinics-header__heading">
          <h2>
            <span className="clinics-header__title-primary">Mis</span>{" "}
            <span className="clinics-header__title-accent">clínicas</span>
          </h2>

          <p className="clinics-header__description">
            {suspendedClinics.length > 0
              ? `Suspendidas por el plan vigente: ${suspendedClinics.map((clinic) => clinic.name).join(", ")}.`
              : "Administra las clínicas de tu organización."}
          </p>
          {adminSuspendedClinics.length > 0 && <p className="clinics-header__description">
            Suspendidas por administración: {adminSuspendedClinics.map((clinic) => clinic.name).join(", ")}.
          </p>}
          {selectedClinic && <p className="clinics-header__description">Clínica elegida: {selectedClinic.name}.</p>}
        </div>

        {subscriptionActive && !showEmptyState && !selectionAvailable && (
          <button
            type="button"
            className="clinic-create-button"
            onClick={() => setCreatingClinic(true)}
          >
            <span aria-hidden="true">+</span>
            Agregar nueva clínica
          </button>
        )}
      </header>

      {activeOrganization && <ClinicPlanSelection key={activeOrganization.id} organizationId={activeOrganization.id} />}
      <div className="clinics-content" ref={contentRef}>
      {!subscriptionActive ? null : loading ? (
        <LoadingScreen variant="section" />
      ) : error ? (
        <p className="clinics-error">{error}</p>
      ) : showEmptyState && (selectionAvailable || organizationClinics.length > 0) ? null : showEmptyState ? (
        <section className="clinics-empty" aria-labelledby="clinics-empty-title">
          <div className="clinics-empty__icon">
            <Building2 size={28} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h3 id="clinics-empty-title">Aún no tienes clínicas registradas</h3>
          <p>Registra una clínica para empezar a gestionar sus citas y su equipo.</p>
          <button
            type="button"
            className="clinic-create-button clinics-empty__action"
            onClick={() => setCreatingClinic(true)}
          >
            <Plus size={18} aria-hidden="true" />
            Agregar primera clínica
          </button>
        </section>
      ) : (
        <div className="clinics-grid" style={{ gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${layout.rows}, minmax(0, 360px))` }}>
          {visibleClinics.map((clinic) => (
            <article
              key={clinic.id}
              className={`clinic-card ${
                editingClinic?.id === clinic.id ? "selected" : ""
              }`}
            >
              <div className="clinic-card-heading">
                <span className="clinic-card-icon">
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                    <path d="M9 9v.01" />
                    <path d="M9 12v.01" />
                    <path d="M9 15v.01" />
                    <path d="M9 18v.01" />
                    <path d="M16 13v.01" />
                    <path d="M16 16v.01" />
                    <path d="M16 19v.01" />
                  </svg>
                </span>

                <div className="clinic-card-title">
                  <h3 title={clinic.name}>{clinic.name || "Sin nombre"}</h3>
                </div>

                <span
                  className={`clinic-status ${
                    clinic.status === "active"
                      ? "clinic-status-active"
                      : "clinic-status-inactive"
                  }`}
                >
                  {clinic.status === "active"
                    ? "Activa"
                    : clinic.status === "inactive"
                      ? "Inactiva"
                      : clinic.status || "Sin estado"}
                </span>
              </div>

              <div className="clinic-card-details">
                <div className="clinic-detail">
                  <span className="clinic-detail-label">
                    Correo electrónico
                  </span>
                  <span className="clinic-detail-value" title={clinic.email ?? undefined}>
                    {clinic.email || "No registrado"}
                  </span>
                </div>

                <div className="clinic-detail">
                  <span className="clinic-detail-label">
                    Teléfono
                  </span>
                  <span className="clinic-detail-value" title={clinic.phone ?? undefined}>
                    {clinic.phone || "No registrado"}
                  </span>
                </div>

                <div className="clinic-detail">
                  <span className="clinic-detail-label">
                    Dirección
                  </span>
                  <span className="clinic-detail-value" title={clinic.address ?? undefined}>
                    {clinic.address || "No registrada"}
                  </span>
                </div>

                <div className="clinic-detail">
                  <span className="clinic-detail-label">
                    Zona horaria
                  </span>
                  <span className="clinic-detail-value" title={clinic.timezone ?? undefined}>
                    {clinic.timezone || "No configurada"}
                  </span>
                </div>
              </div>

              <div className="clinic-card-actions">
                <button
                  type="button"
                  className="clinic-edit-button"
                  onClick={() => setEditingClinic(clinic)}
                >
                  Editar clínica
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      </div>

      {subscriptionActive && !loading && !error && clinics.length > 0 && (
        <nav className="clinics-pagination" aria-label="Páginas de clínicas">
          <span className="clinics-pagination__count" aria-live="polite">
            {firstClinic + 1}–{Math.min(firstClinic + pageSize, clinics.length)} de {clinics.length} clínicas
          </span>
          <div className="clinics-pagination__controls">
            <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} aria-label="Página anterior">Anterior</button>
            <span aria-live="polite">{currentPage + 1} / {pageCount}</span>
            <button type="button" disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)} aria-label="Página siguiente">Siguiente</button>
          </div>
        </nav>
      )}

      {/* Modal para crear una clínica */}
      {creatingClinic && (
        <CreateClinicModal
          onClose={() => setCreatingClinic(false)}
          onSaved={handleClinicCreated}
        />
      )}

      {/* Modal para editar o eliminar una clínica */}
      {editingClinic && (
        <EditClinicModal
          key={editingClinic.id}
          clinic={editingClinic}
          onClose={() => setEditingClinic(null)}
          onSaved={handleClinicUpdated}
          onDeleted={handleClinicDeleted}
        />
      )}
    </section>
  );
}
