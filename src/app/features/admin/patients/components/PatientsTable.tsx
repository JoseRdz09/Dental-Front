import { ClipboardList, Eye, FileText, Grid2X2, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";
import type { Patient } from "../types/patient";

interface Props {
  rows: Patient[];
  loading: boolean;
  failed: boolean;
  searching: boolean;
  onRetry: () => void;
  clinical: boolean;
  followupOnly: boolean;
  showOdontogram: boolean;
  onCreate?: () => void;
  onView: (id: number) => void;
  onRecord: (id: number) => void;
  onEdit: (id: number) => void;
  onDelete: (patient: Patient) => void;
}

const STATUS: Record<string, string> = { active: "Activo", inactive: "Inactivo" };

export default function PatientsTable(props: Props) {
  const { rows, loading, failed, searching } = props;

  const message = loading ? (
    <td colSpan={5} className="patients-page__loading">
      <LoadingScreen variant="section" label="Cargando pacientes…" />
    </td>
  ) : failed ? (
    <td colSpan={5} className="patients-page__empty">
      <strong>No se pudieron cargar los pacientes.</strong>
      <button type="button" className="patient-button patient-button--secondary" onClick={props.onRetry}>
        Reintentar
      </button>
    </td>
  ) : rows.length === 0 ? (
    <td colSpan={5} className="patients-page__empty">
      <span className="patients-page__empty-icon">♙</span>
      <strong>{searching ? "No se encontraron pacientes" : "No hay pacientes registrados"}</strong>
      <span>
        {searching
          ? "Intenta buscar con otro nombre o apellido."
          : props.onCreate ? "Registra un paciente para comenzar a llenar el directorio de tu clínica." : "El directorio de esta clínica está vacío."}
      </span>
      {!searching && props.onCreate && (
        <button type="button" className="patient-button patient-button--primary" onClick={props.onCreate}>
          Registrar primer paciente
        </button>
      )}
    </td>
  ) : null;

  return (
    <div className="patients-page__table-wrapper">
      <table className="patients-page__table">
        <thead>
          <tr>
            {["Paciente", "Expediente", "Teléfono", "Estado", "Acciones"].map((title) => (
              <th key={title}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {message ? (
            <tr>{message}</tr>
          ) : (
            rows.map((patient) => {
              const actions = props.followupOnly ? [
                { label: "Ver seguimiento", Icon: ClipboardList, run: () => props.onRecord(patient.id), className: "patients-page__followup-action" },
              ] : [
                { label: "Ver expediente", Icon: FileText, run: () => props.onRecord(patient.id) },
                ...(props.clinical
                  ? [{ label: "Información del paciente", Icon: Eye, run: () => props.onView(patient.id) }]
                  : [
                      { label: "Editar paciente", Icon: Pencil, run: () => props.onEdit(patient.id), className: "patients-page__view-action" },
                      { label: "Eliminar paciente", Icon: Trash2, run: () => props.onDelete(patient), className: "patients-page__delete-action" },
                    ]),
              ];

              return (
                <tr key={patient.id}>
                  <td>
                    <div className="patients-page__person">
                      <span className="patients-page__avatar">
                        {(patient.first_name || "?").trim().charAt(0).toUpperCase()}
                      </span>
                      {patient.first_name} {patient.last_name}
                    </div>
                  </td>
                  <td className={patient.record_clinical ? "patients-page__record" : undefined}>
                    {patient.record_clinical || "—"}
                  </td>
                  <td>{patient.phone || "—"}</td>
                  <td>
                    <span
                      className={`patients-page__status patients-page__status--${patient.status === "active" ? "active" : "inactive"}`}
                    >
                      {STATUS[patient.status] ?? (patient.status || "Sin estado")}
                    </span>
                  </td>
                  <td>
                    <div className="patients-page__actions">
                      {props.showOdontogram && (
                        <Link
                          className="patients-page__view-action"
                          to={`/patients/${patient.id}/odontograma`}
                          title="Abrir odontograma"
                          aria-label={`Abrir odontograma de ${patient.first_name} ${patient.last_name}`}
                        >
                          <Grid2X2 size={18} aria-hidden="true" />
                        </Link>
                      )}
                      {actions.map(({ label, Icon, run, className = undefined }) => (
                        <button
                          key={label}
                          type="button"
                          className={className}
                          title={label}
                          aria-label={`${label}: ${patient.first_name}`}
                          onClick={run}
                        >
                          <Icon size={18} aria-hidden="true" />
                          {props.followupOnly && <span>{label}</span>}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
