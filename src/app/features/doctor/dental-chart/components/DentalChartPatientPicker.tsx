import { useState } from "react";
import { ArrowRight, Building2, ClipboardList, Search, UserRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import { usePatients } from "../../../admin/patients/hooks/usePatients";
import { useAuth } from "../../../auth/hooks/useAuth";

function PatientList({ clinicId, path }: { clinicId: number; path: string }) {
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [page, setPage] = useState(1);
  const patients = usePatients(page, submittedSearch, clinicId);
  const data = patients.data;

  return (
    <>
      <form className="dc-picker__search" role="search" onSubmit={(event) => {
        event.preventDefault();
        const query = search.trim();
        if (query.length === 1) return;
        setSubmittedSearch(query);
        setPage(1);
      }}>
        <label htmlFor="dc-patient-search">Buscar paciente</label>
        <div className="dc-picker__search-controls">
          <div className="dc-picker__input-wrap">
            <Search size={17} aria-hidden="true" />
            <input
              id="dc-patient-search"
              type="search"
              maxLength={100}
              value={search}
              placeholder="Nombre o apellidos"
              aria-describedby="dc-patient-search-hint"
              onChange={(event) => setSearch(event.target.value)}
            />
            {(search || submittedSearch) && (
              <button
                type="button"
                className="dc-picker__reset"
                aria-label="Limpiar búsqueda"
                onClick={() => {
                  setSearch("");
                  setSubmittedSearch("");
                  setPage(1);
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="submit" disabled={search.trim().length === 1}>Buscar</button>
        </div>
        <small id="dc-patient-search-hint">Escribe al menos 2 letras y pulsa Buscar.</small>
      </form>
      {patients.isPending ? (
        <p className="dc-picker__state" role="status">Cargando pacientes…</p>
      ) : patients.isError ? (
        <div className="dc-picker__error">
          <p role="alert">No se pudieron cargar los pacientes.</p>
          <button type="button" onClick={() => void patients.refetch()}>Reintentar</button>
        </div>
      ) : data && (
        <>
          <div className="dc-picker__results" role="status">
            <span>{data.total} {data.total === 1 ? "paciente" : "pacientes"}{submittedSearch ? " encontrados" : " registrados"}</span>
            {patients.isFetching && <span>Actualizando…</span>}
          </div>
          {data.data.length ? (
            <ul className="dc-picker__list">
              {data.data.map((patient) => (
                <li key={patient.id}>
                  <Link to={`${path}/${patient.id}`} aria-label={`Abrir odontograma de ${patient.first_name} ${patient.last_name}`}>
                    <span className="dc-picker__avatar" aria-hidden="true">
                      {`${patient.first_name.trim().charAt(0)}${patient.last_name.trim().charAt(0)}`.toUpperCase() || <UserRound size={17} />}
                    </span>
                    <span className="dc-picker__patient-info">
                      <strong>{patient.first_name} {patient.last_name}</strong>
                      <small>Expediente: {patient.record_clinical || "Sin folio"}</small>
                      <small>{patient.phone || "Sin teléfono registrado"}</small>
                    </span>
                    <span className="dc-picker__open">
                      Abrir <ArrowRight size={16} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dc-picker__state" role="status">
              <UserRound size={24} aria-hidden="true" />
              <p>{submittedSearch ? "No se encontraron pacientes." : "Esta clínica aún no tiene pacientes."}</p>
              {submittedSearch && <small>Prueba con otro nombre o limpia la búsqueda.</small>}
            </div>
          )}
          {(page > 1 || data.last_page > 1) && (
            <nav className="dc-picker__pagination" aria-label="Páginas de pacientes">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
              <span>Página {data.current_page} de {data.last_page}</span>
              <button type="button" disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>Siguiente</button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

export default function DentalChartPatientPicker({ path }: { path: string }) {
  const { activeClinic, loading } = useAuth();

  return (
    <section className="dc-card dc-picker">
      <header className="dc-picker__header">
        <span className="dc-picker__icon" aria-hidden="true"><ClipboardList size={22} /></span>
        <div>
          <h1>Odontograma digital</h1>
          <p>Selecciona un paciente para consultar o actualizar su odontograma.</p>
        </div>
        {activeClinic && <span className="dc-picker__clinic"><Building2 size={15} aria-hidden="true" />{activeClinic.name}</span>}
      </header>
      {loading ? <p role="status">Cargando sesión…</p> : activeClinic ? (
        <>
          <PatientList key={activeClinic.id} clinicId={activeClinic.id} path={path} />
        </>
      ) : <p role="status">Tu cuenta no tiene una clínica asignada.</p>}
    </section>
  );
}
