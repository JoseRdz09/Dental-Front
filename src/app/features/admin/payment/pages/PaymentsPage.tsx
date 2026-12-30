
import { useEffect, useMemo, useState } from "react";
import { CircleDollarSign } from "lucide-react";
import { Link } from "react-router-dom";

import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

import PatientPaymentModal from "../components/PatientPaymentModal";
import { useActiveClinic } from "../hooks/debtors/useActiveClinic";
import {
  useReceivables,
  type ReceivablesSortBy,
} from "../hooks/usePatientAccount";

import "../css/PaymentPage.css";
import { usePaymentLiveStatus } from "../hooks/PaymentUpdatesProvider";
import { useAppointmentLiveStatus } from "../../appointments/hooks/AppointmentUpdatesProvider";
import { useAppointmentStats } from "../../appointments/hooks/useAppointmentStats";

/* ==========================================
   CONSTANTES Y UTILIDADES
========================================== */

const PER_PAGE = 9;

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

const daysSince = (iso: string) =>
  Math.max(
    Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000),
    0,
  );

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

/* ==========================================
   COMPONENTE
========================================== */

export default function PaymentsPage() {
  const liveStatus = usePaymentLiveStatus();
  const {
    clinics,
    clinicId,
    selectClinic,
    loading: clinicsLoading,
    error: clinicsError,
  } = useActiveClinic();
  const appointmentLiveStatus = useAppointmentLiveStatus(clinicId);
  const cashierStatus = useAppointmentStats(clinicId, appointmentLiveStatus);
  const canCollect = cashierStatus.data?.cashier_shift_active === true;

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<ReceivablesSortBy>("oldest");

  const [collect, setCollect] = useState<{
    id: number;
    name: string;
  } | null>(null);
  useEffect(() => {
    if (!canCollect) setCollect(null);
  }, [canCollect]);

  // Si cambia la clínica, siempre comenzamos desde la primera página.
  useEffect(() => {
    setPage(1);
  }, [clinicId]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    isPlaceholderData,
    refetch,
  } = useReceivables(clinicId, {
    page,
    perPage: PER_PAGE,
    search: search.trim(),
    sortBy,
  });

  // La búsqueda y el ordenamiento los realiza el backend.
  const patients = data?.patients ?? [];

  const lastPage = data?.meta.lastPage ?? 1;
  const currentPage = data?.meta.currentPage ?? page;

  useEffect(() => {
    if (!isPlaceholderData && data && page !== data.meta.currentPage) setPage(data.meta.currentPage);
  }, [data, isPlaceholderData, page]);

  const pages = useMemo(
    () => Array.from({ length: lastPage }, (_, index) => index + 1),
    [lastPage],
  );

  const oldestDays = data?.oldestAt ? daysSince(data.oldestAt) : null;

  /* ==========================================
     MANEJADORES
  ========================================== */

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSort = (value: ReceivablesSortBy) => {
    setSortBy(value);
    setPage(1);
  };

  const handleClinicChange = (id: number) => {
    setPage(1);
    selectClinic(id);
  };

  /* ==========================================
     ESTADOS PREVIOS AL RENDER
  ========================================== */

  if (clinicsLoading) {
    return <LoadingScreen />;
  }

  if (clinicsError || clinicId === null) {
    return (
      <section className="pay-page">
        <p role="alert">
          {clinicsError
            ? "No se pudieron cargar las clínicas."
            : "No hay una clínica disponible."}
        </p>
      </section>
    );
  }

  if (isLoading || (data === undefined && liveStatus === "connecting")) {
    return <LoadingScreen />;
  }

  /* ==========================================
     RENDER
  ========================================== */

  return (
    <section className="pay-page">
      {/* HEADER */}

      <header className="pay-page__header">
        <div className="pay-page__heading">
          <h1 className="pay-page__title">Pagos y adeudos</h1>

          <p className="pay-page__description">
            Pacientes con adeudo en citas completadas.
          </p>
        </div>

        {clinics.length > 1 && (
          <label className="pay-field">
            <span>Clínica</span>

            <select
              value={clinicId}
              onChange={(e) => handleClinicChange(Number(e.target.value))}
            >
              {clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>

      {!canCollect && (
        <p className="pay-alert" role="status">
          {cashierStatus.isPending ? "Verificando el turno de caja…" : "Activa la caja para registrar cobros."}{" "}
          <Link to="/dashboard">Ir al calendario</Link>
        </p>
      )}

      {/* ERROR */}
      {liveStatus === "unavailable" && !isError && (
        <p role="status">Los adeudos se actualizan cada 30 segundos mientras vuelve la conexión en vivo.</p>
      )}

      {isError && (
        <div className="pay-alert" role="alert">
          <p>No se pudieron cargar las cuentas por cobrar.</p>

          <button type="button" onClick={() => void refetch()}>
            Reintentar
          </button>
        </div>
      )}

      {/* CONTENIDO */}

      {data && !isError && (
        <>
          {/* RESUMEN */}

          <div className="pay-summary">
            <article className="pay-card pay-card--debt">
              <span>Total por cobrar</span>
              <strong>{formatCurrency(data.total)}</strong>
            </article>

            <article className="pay-card">
              <span>Pacientes con adeudo</span>
              <strong>{data.patientsCount}</strong>
            </article>

            <article className="pay-card">
              <span>Adeudo más antiguo</span>
              <strong>
                {oldestDays === null
                  ? "—"
                  : `${oldestDays} días`}
              </strong>
            </article>
          </div>

          {/* SIN ADEUDOS GLOBALES */}

          {data.patientsCount === 0 ? (
            <div className="pay-empty">
              <strong>Sin adeudos pendientes</strong>
              <p>Todas las citas completadas están pagadas.</p>
            </div>
          ) : (
            <>
              {/* FILTROS */}

              <div className="pay-filters">
                <label className="pay-field">
                  <span>Buscar paciente</span>

                  <input
                    type="search"
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Nombre del paciente..."
                    autoComplete="off"
                  />
                </label>

                <label className="pay-field">
                  <span>Ordenar por</span>

                  <select
                    value={sortBy}
                    onChange={(e) =>
                      handleSort(e.target.value as ReceivablesSortBy)
                    }
                  >
                    <option value="oldest">Adeudo más antiguo</option>
                    <option value="amount">Mayor monto</option>
                    <option value="name">Nombre</option>
                  </select>
                </label>

                {isFetching && (
                  <span className="pay-filters__status" role="status">
                    Actualizando...
                  </span>
                )}
              </div>

              {/* LISTA DE PACIENTES */}

              {patients.length === 0 ? (
                <div className="pay-empty">
                  <strong>No se encontraron pacientes</strong>
                  <p>Intenta con otro nombre de búsqueda.</p>
                </div>
              ) : (
                <div className="pay-patients-list">
                  {patients.map((patient) => (
                    <article
                      className="pay-patient-card"
                      key={patient.patientId}
                    >
                      {/* INFORMACIÓN DEL PACIENTE */}

                      <div className="pay-patient">
                        <div className="pay-patient-avatar">
                          {getInitials(patient.patientName)}
                        </div>

                        <div className="pay-patient-info">
                          <strong className="pay-patient-name">
                            {patient.patientName}
                          </strong>

                          <span className="pay-patient-subtitle">
                            Paciente con saldo pendiente
                          </span>
                        </div>
                      </div>

                      {/* CITAS CON SALDO */}

                      <div className="pay-patient-section">
                        <span className="pay-label">
                          CITAS CON SALDO
                        </span>

                        <strong className="pay-detail-value">
                          {patient.appointmentsCount}
                        </strong>

                        <span className="pay-detail">
                          {patient.appointmentsCount === 1
                            ? "Cita pendiente"
                            : "Citas pendientes"}
                        </span>
                      </div>

                      {/* ANTIGÜEDAD */}

                      <div className="pay-patient-section">
                        <span className="pay-label">
                          ADEUDO DESDE
                        </span>

                        <strong className="pay-detail-value">
                          {formatDate(patient.oldestAt)}
                        </strong>

                        <span className="pay-detail">
                          Hace {daysSince(patient.oldestAt)} días
                        </span>
                      </div>

                      {/* ADEUDO */}

                      <div className="pay-patient-debt">
                        <span className="pay-label">
                          TOTAL PENDIENTE
                        </span>

                        <strong>
                          {formatCurrency(patient.balance)}
                        </strong>
                      </div>

                      {/* ACCIONES */}

                      <div className="pay-patient-actions">
                        <button
                          type="button"
                          className="pay-btn pay-btn--primary"
                          disabled={!canCollect}
                          onClick={() =>
                            setCollect({
                              id: patient.patientId,
                              name: patient.patientName,
                            })
                          }
                        >
                          <CircleDollarSign aria-hidden="true" />
                          Cobrar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* PAGINACIÓN */}

              {lastPage > 1 && (
                <nav
                  className="pay-pagination"
                  aria-label="Paginación de pacientes con adeudo"
                >
                  <button
                    type="button"
                    className="pay-pagination__arrow"
                    disabled={currentPage <= 1 || isFetching}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Anterior
                  </button>

                  <div className="pay-pagination__pages">
                    {pages.map((pageNumber) => (
                      <button
                        key={pageNumber}
                        type="button"
                        className={`pay-pagination__page ${
                          currentPage === pageNumber
                            ? "is-active"
                            : ""
                        }`}
                        aria-current={
                          currentPage === pageNumber ? "page" : undefined
                        }
                        disabled={isFetching}
                        onClick={() => setPage(pageNumber)}
                      >
                        {pageNumber}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="pay-pagination__arrow"
                    disabled={currentPage >= lastPage || isFetching}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Siguiente
                  </button>
                </nav>
              )}

              {/* INFORMACIÓN DE PAGINACIÓN */}

              <div className="pay-pagination__info">
                Página {currentPage} de {lastPage}
                {" · "}
                {data.meta.total} pacientes encontrados
              </div>
            </>
          )}
        </>
      )}

      {/* MODAL DE COBRO */}

      {canCollect && collect && (
        <PatientPaymentModal
          key={collect.id}
          clinicId={clinicId}
          patientId={collect.id}
          patientName={collect.name}
          onCashierUnavailable={() => cashierStatus.refetch()}
          onClose={() => setCollect(null)}
        />
      )}
    </section>
  );
}
