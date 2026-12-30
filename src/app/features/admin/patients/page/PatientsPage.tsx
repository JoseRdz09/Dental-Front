import { lazy, Suspense } from "react";
import { Search, X } from "lucide-react";
import LoadingScreenMin from "../../../../../assets/shared/components/LoadingScreenMin";

import { useAuth } from "../../../auth/hooks/useAuth";
import { usePlanAccess } from "../../../plan-access/hooks/usePlanAccess";
import { usePatientsPage } from "../hooks/usePatientsPage";
import PatientsTable from "../components/PatientsTable";
import PatientModal from "../components/PatientModal";
import DeletePatientModal from "../components/DeletePatientModal";
import "../css/PatientsPage.css";

// Solo se descarga al abrir un expediente.
const PatientRecord = lazy(
  () => import("../../record-medical/components/PatientRecord")
);
const PatientClinicalRecordDialog = lazy(
  () => import("../../../doctor/prescription/components/PatientClinicalRecordDialog")
);

export default function PatientsPage({ view = "directory" }: { view?: "directory" | "treatment-followup" }) {
  const { role, activeClinic } = useAuth();
  const isDoctor = role === "doctor";
  const followupOnly = isDoctor && view === "treatment-followup";
  const { data: planAccess } = usePlanAccess();
  const p = usePatientsPage(activeClinic?.id);
  const clinicalPatient = isDoctor ? p.rows.find(({ id }) => id === p.recordId) : undefined;
  const searching = p.search.trim() !== "";
  const recordLoading = (
    <div className="patients-page__record-loading">
      <LoadingScreenMin
        variant="section"
        label={followupOnly ? "Abriendo seguimiento…" : "Abriendo expediente…"}
      />
    </div>
  );

  return (
    <main className="patients-page">
      <header className="patients-page__header">
        <div className="patients-page__heading">
          <h2 className="patients-page__title">
            <span className="patients-page__title-primary">{followupOnly ? "Seguimiento" : "Lista"}</span>{" "}
            <span className="patients-page__title-accent">{followupOnly ? "de tratamientos" : "de pacientes"}</span>
          </h2>
          <p className="patients-page__description">
            {followupOnly ? "Elige un paciente para consultar sus tratamientos realizados y planear el próximo."
              : isDoctor ? "Consulta la información clínica de tus pacientes." : "Administra los expedientes de tus pacientes."}
          </p>
        </div>
        {!isDoctor && (
          <button type="button" className="patient-button patient-button--primary" onClick={p.openCreate}>
            <span aria-hidden="true">＋</span>
            Nuevo paciente
          </button>
        )}
      </header>

      <section className="patients-page__stats">
        <div className="patients-page__stat">
          <span className="patients-page__stat-icon">♙</span>
          <div>
            <span>Total de pacientes</span>
            <strong>{p.total}</strong>
          </div>
        </div>
      </section>

      <section className="patients-page__panel">
        <div className="patients-page__panel-header">
          <div>
            <h2>Directorio de pacientes</h2>
          </div>

          <div className="patients-page__search">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar paciente por nombre o apellidos..."
              value={p.search}
              onChange={(e) => p.changeSearch(e.target.value)}
              aria-label="Buscar pacientes"
            />
            {p.search && (
              <button type="button" onClick={() => p.changeSearch("")} aria-label="Limpiar búsqueda">
                <X size={18} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="patient-button patient-button--secondary"
            onClick={p.refresh}
            disabled={p.isFetching}
          >
            {p.isFetching ? "Actualizando..." : "Actualizar"}
          </button>
        </div>

        <PatientsTable
          rows={p.rows}
          loading={p.isLoading}
          failed={Boolean(p.error)}
          searching={searching}
          onRetry={p.refresh}
          onCreate={isDoctor ? undefined : p.openCreate}
          clinical={isDoctor}
          followupOnly={followupOnly}
          showOdontogram={isDoctor && !followupOnly && planAccess?.modules.odontogram === true}
          onView={(id) => void p.openPatient(id, "view")}
          onRecord={p.openRecord}
          onEdit={(id) => void p.openPatient(id, "edit")}
          onDelete={p.setDeleteTarget}
        />

        <footer className="patients-page__pagination">
          <span>
            {searching ? `${p.found} pacientes encontrados` : `${p.total} pacientes registrados`}
            {" · "}Página {p.page} de {p.totalPages}
          </span>
          <div>
            <button
              type="button"
              className="patient-button patient-button--secondary"
              disabled={p.isLoading || p.page <= 1}
              onClick={() => p.setCurrentPage(p.page - 1)}
            >
              Anterior
            </button>
            <button
              type="button"
              className="patient-button patient-button--secondary"
              disabled={p.isLoading || p.page >= p.totalPages}
              onClick={() => p.setCurrentPage(p.page + 1)}
            >
              Siguiente
            </button>
          </div>
        </footer>
      </section>

      {p.modal && (
        <PatientModal
          mode={p.modal.mode}
          patient={p.modal.patient}
          loading={p.saving}
          onClose={p.closeModal}
          onSave={(payload) => void p.save(payload)}
        />
      )}

      {p.deleteTarget && (
        <DeletePatientModal
          patientName={`${p.deleteTarget.first_name} ${p.deleteTarget.last_name}`}
          loading={p.saving}
          onClose={() => {
            if (!p.saving) p.setDeleteTarget(null);
          }}
          onConfirm={() => void p.confirmDelete()}
        />
      )}

      {clinicalPatient && (
        <Suspense fallback={recordLoading}>
          <PatientClinicalRecordDialog
            key={clinicalPatient.id}
            patient={clinicalPatient}
            onClose={p.closeRecord}
            initialView={followupOnly ? "followup" : "options"}
          />
        </Suspense>
      )}
      {!isDoctor && p.recordId !== null && (
        <Suspense fallback={recordLoading}>
          <PatientRecord patientId={p.recordId} onClose={p.closeRecord} />
        </Suspense>
      )}
    </main>
  );
}
