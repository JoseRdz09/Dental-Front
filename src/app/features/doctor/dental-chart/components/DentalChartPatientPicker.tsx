import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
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
      <form className="dc-picker__search" onSubmit={(event) => {
        event.preventDefault();
        const query = search.trim();
        if (query.length === 1) return;
        setSubmittedSearch(query);
        setPage(1);
      }}>
        <label htmlFor="dc-patient-search">Nombre o apellidos</label>
        <div>
          <input
            id="dc-patient-search"
            type="search"
            maxLength={100}
            value={search}
            placeholder="Buscar paciente"
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" disabled={search.trim().length === 1}>
            <Search size={16} aria-hidden="true" /> Buscar
          </button>
        </div>
      </form>
      {patients.isPending ? (
        <p role="status">Cargando pacientes…</p>
      ) : patients.isError ? (
        <div className="dc-picker__error">
          <p role="alert">No se pudieron cargar los pacientes.</p>
          <button type="button" onClick={() => void patients.refetch()}>Reintentar</button>
        </div>
      ) : data && (
        <>
          {data.data.length ? (
            <ul className="dc-picker__list">
              {data.data.map((patient) => (
                <li key={patient.id}>
                  <Link to={`${path}/${patient.id}`}>
                    <span>
                      <strong>{patient.first_name} {patient.last_name}</strong>
                      <small>{patient.record_clinical || "Sin folio"}</small>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status">{submittedSearch ? "No se encontraron pacientes." : "Esta clínica aún no tiene pacientes."}</p>
          )}
          {(page > 1 || data.last_page > 1) && (
            <div className="dc-picker__pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
              <span>Página {data.current_page} de {data.last_page}</span>
              <button type="button" disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>Siguiente</button>
            </div>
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
      <h1>Odontograma digital</h1>
      {loading ? <p role="status">Cargando sesión…</p> : activeClinic ? (
        <>
          <p>Selecciona un paciente de <strong>{activeClinic.name}</strong> para abrir su odontograma.</p>
          <PatientList key={activeClinic.id} clinicId={activeClinic.id} path={path} />
        </>
      ) : <p role="status">Tu cuenta no tiene una clínica asignada.</p>}
    </section>
  );
}
