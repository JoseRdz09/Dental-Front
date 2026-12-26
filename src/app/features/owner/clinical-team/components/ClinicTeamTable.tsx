
import { useEffect, useRef, useState } from "react";
import type {
  ClinicTeamMember,
  ClinicTeamTableProps,
} from "../types/clinicTeam";
import {Pencil, Trash2 } from "lucide-react";

import "../css/ClinicTeamTable.css";

const ROLE_LABELS: Record<ClinicTeamMember["role"], string> = {
  dentist: "Odontólogo",
  assistant: "Asistente dental",
  clinic_admin: "Recepcionista",
  cashier: "Cajero",
};

function formatDate(date: string | null | undefined): string {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function getInitial(name: string | null | undefined): string {
  return name?.trim().charAt(0).toUpperCase() || "?";
}

export default function ClinicTeamTable({
  members,
  total,
  loading,
  error,
  clinicId,
  onReload,
  onEdit,
  onDelete,
}: ClinicTeamTableProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ compact: false, pageSize: 1 });
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(members.length / layout.pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const firstMember = currentPage * layout.pageSize;
  const visibleMembers = members.slice(firstMember, firstMember + layout.pageSize);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const compact = width < 720;
      const pageSize = Math.max(1, Math.min(10, compact
        ? Math.floor((height + 10) / 176)
        : Math.floor((height - 46) / 72)));
      setLayout((previous) => previous.compact === compact && previous.pageSize === pageSize
        ? previous
        : { compact, pageSize });
    });

    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="clinic-team__roster" data-compact={layout.compact}>
      <header className="clinic-team__roster-heading">
        <h2>Integrantes</h2>
        <span>{total} en esta clínica</span>
      </header>

      <div className="clinic-team__roster-content" ref={contentRef}>
      {clinicId === null ? (
        <div className="clinic-team__state">
          Selecciona una clínica para consultar a sus integrantes.
        </div>
      ) : loading ? (
        <div className="clinic-team__state" role="status">
          Cargando equipo clínico...
        </div>
      ) : error ? (
        <div className="clinic-team__error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={onReload}>
            Reintentar
          </button>
        </div>
      ) : (
        <div className="clinic-team__table-wrapper">
          <table className="clinic-team__table" aria-label="Integrantes de la clínica">
            <thead>
              <tr>
                <th scope="col">Profesional</th>
                <th scope="col">Correo electrónico</th>
                <th scope="col">Rol</th>
                <th scope="col">Fecha de incorporación</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {visibleMembers.map((member) => (
                <tr key={`${member.clinic_id}-${member.user_id}`}>
                  <td>
                    <div className="clinic-team__person">
                      <span
                        className="clinic-team__avatar"
                        aria-hidden="true"
                      >
                        {getInitial(member.name)}
                      </span>
                      <strong title={member.name}>{member.name}</strong>
                    </div>
                  </td>

                  <td className="clinic-team__member-email" title={member.email}>
                    <span className="clinic-team__email-text">{member.email}</span>
                  </td>

                  <td data-label="Rol">
                    <span className="clinic-team__role">
                      {ROLE_LABELS[member.role] ?? member.role}
                    </span>
                  </td>

                  <td data-label="Incorporación">{formatDate(member.created_at)}</td>

                  <td className="clinic-team__member-actions">
                    <div className="clinic-team__actions">
                      <button
                        type="button"
                        className="clinic-team__edit-button"
                        onClick={() => onEdit(member)}
                        aria-label={`Editar a ${member.name}`}
                        title={`Editar a ${member.name}`}
                      >
                       <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="clinic-team__delete-button"
                        onClick={() => onDelete(member)}
                        aria-label={`Eliminar a ${member.name}`}
                        title={`Eliminar a ${member.name}`}
                      >
                       <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>

      {!loading && !error && members.length > 0 && (
        <nav className="clinic-team__pagination" aria-label="Páginas de integrantes">
          <span aria-live="polite">{firstMember + 1}–{Math.min(firstMember + layout.pageSize, members.length)} de {members.length}</span>
          <div className="clinic-team__pagination-controls">
            <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} aria-label="Página anterior">Anterior</button>
            <span aria-live="polite">{currentPage + 1} / {pageCount}</span>
            <button type="button" disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)} aria-label="Página siguiente">Siguiente</button>
          </div>
        </nav>
      )}
    </section>
  );
}
