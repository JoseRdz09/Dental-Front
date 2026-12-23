import { useEffect, useRef, useState } from "react";

import { useReceivables } from "../hooks/usePatientAccount";
import "../css/PaymentModal.css";

interface Props {
  clinicId: number;
  onCollect: (patient: { id: number; name: string }) => void;
  onClose: () => void;
}

type SortBy = "oldest" | "amount";

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

const formatCurrency = (n: number) => money.format(n);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

/** Días transcurridos desde la fecha de la cita más antigua con adeudo. */
const daysSince = (iso: string) =>
  Math.max(
    Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000),
    0,
  );

export default function ReceivablesModal({
  clinicId,
  onCollect,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>("oldest");
  const [search, setSearch] = useState("");

  const { data, isLoading, isError, isPlaceholderData, refetch } =
    useReceivables(clinicId, { page, search: search.trim(), sortBy });

  const patients = data?.patients ?? [];

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="appt-modal pay-modal"
      aria-labelledby="receivables-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="appt-modal__form">
        <h2 id="receivables-title" className="appt-modal__title">
          Cuentas por cobrar
        </h2>

        {isLoading && <p role="status">Cargando adeudos…</p>}

        {isError && (
          <div className="appt-modal__error" role="alert">
            <p>No se pudieron cargar las cuentas por cobrar.</p>
            <button
              type="button"
              className="appt-btn"
              onClick={() => void refetch()}
            >
              Reintentar
            </button>
          </div>
        )}

        {data && (
          <>
            <div className="appt-items__summary">
              <div>
                <span>Total por cobrar</span>
                <small>
                  {data.patientsCount}{" "}
                  {data.patientsCount === 1 ? "paciente" : "pacientes"} con
                  adeudo
                </small>
              </div>
              <strong>{formatCurrency(data.total)}</strong>
            </div>

            {data.patientsCount === 0 ? (
              <div className="appt-items__empty">
                <strong>Sin adeudos pendientes</strong>
                <p>Todas las citas completadas están pagadas.</p>
              </div>
            ) : (
              <>
                <div className="appt-row">
                  <label className="appt-field">
                    <span>Buscar paciente</span>
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Nombre…"
                      autoComplete="off"
                    />
                  </label>

                  <label className="appt-field">
                    <span>Ordenar por</span>
                    <select
                      value={sortBy}
                      onChange={(e) => {
                        setSortBy(e.target.value as SortBy);
                        setPage(1);
                      }}
                    >
                      <option value="oldest">Adeudo más antiguo</option>
                      <option value="amount">Mayor monto</option>
                    </select>
                  </label>
                </div>

                <div className="appt-items__table">
                  {patients.length === 0 && (
                    <p role="status">No se encontraron pacientes.</p>
                  )}

                  {patients.map((p) => (
                    <div className="appt-items__item" key={p.patientId}>
                      <div className="appt-items__item-info">
                        <strong>{p.patientName}</strong>
                        <span>
                          {p.appointmentsCount}{" "}
                          {p.appointmentsCount === 1 ? "cita" : "citas"} · desde{" "}
                          {formatDate(p.oldestAt)} ({daysSince(p.oldestAt)}{" "}
                          días)
                        </span>
                      </div>

                      <strong className="appt-items__total">
                        {formatCurrency(p.balance)}
                      </strong>

                      <button
                        type="button"
                        className="appt-btn appt-btn--secondary"
                        disabled={isPlaceholderData}
                        onClick={() =>
                          onCollect({ id: p.patientId, name: p.patientName })
                        }
                      >
                        Cobrar
                      </button>
                    </div>
                  ))}
                </div>

                {data.meta.lastPage > 1 && (
                  <nav className="appt-modal__actions" aria-label="Páginas de adeudos">
                    <button
                      type="button"
                      className="appt-btn"
                      disabled={isPlaceholderData || data.meta.currentPage <= 1}
                      onClick={() => setPage(data.meta.currentPage - 1)}
                    >
                      Anterior
                    </button>
                    <span>Página {data.meta.currentPage} de {data.meta.lastPage}</span>
                    <button
                      type="button"
                      className="appt-btn"
                      disabled={isPlaceholderData || data.meta.currentPage >= data.meta.lastPage}
                      onClick={() => setPage(data.meta.currentPage + 1)}
                    >
                      Siguiente
                    </button>
                  </nav>
                )}
              </>
            )}
          </>
        )}

        <div className="appt-modal__actions">
          <button type="button" className="appt-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </dialog>
  );
}
