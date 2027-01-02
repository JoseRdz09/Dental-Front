import { useEffect, useState } from "react";
import {
  ArrowDownWideNarrow, Building2, CalendarClock, CheckCircle2, ChevronLeft, ChevronRight,
  CircleDollarSign, Info, RefreshCw, Search, Users, Wallet, X,
} from "lucide-react";
import { Link } from "react-router-dom";

import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

import PatientPaymentModal from "../components/PatientPaymentModal";
import { useActiveClinic } from "../hooks/debtors/useActiveClinic";
import {
  useReceivables,
  type ReceivablesSortBy,
} from "../hooks/usePatientAccount";

import type { ReceivablePatient } from "../services/patientAccountService";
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
    activeClinic,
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
  const firstPatient = (currentPage - 1) * (data?.meta.perPage ?? PER_PAGE) + 1;
  const range = patients.length > 1 ? `${firstPatient}–${firstPatient + patients.length - 1}` : firstPatient;

  useEffect(() => {
    if (!isPlaceholderData && data && page !== data.meta.currentPage) setPage(data.meta.currentPage);
  }, [data, isPlaceholderData, page]);

  const pageStart = Math.max(1, Math.min(currentPage - 2, lastPage - 4));
  const pages = Array.from({ length: Math.min(5, lastPage) }, (_, i) => pageStart + i);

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
    setCollect(null);
    setSearch("");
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
        <p className="pay-alert" role="alert">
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
      <div className="pay-view">
        <header className="pay-page__header">
          <h1>Pagos y adeudos</h1>
          <span className="pay-clinic"><Building2 size={16} aria-hidden /><span>{activeClinic?.name}</span></span>
        </header>

        <div className="pay-toolbar">
          {clinics.length > 1 && (
            <select aria-label="Cambiar clínica" value={clinicId} onChange={e => handleClinicChange(Number(e.target.value))}>
              {clinics.map(clinic => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}
            </select>
          )}
          <span className="pay-shift" data-active={canCollect} role="status">
            {cashierStatus.isPending ? "Verificando caja…" : canCollect ? "Caja activa" : "Caja no disponible"}
          </span>
          <button type="button" disabled={isFetching} onClick={() => void refetch()} aria-busy={isFetching}>
            <RefreshCw size={16} aria-hidden /> {isFetching ? "Actualizando…" : "Actualizar"}
          </button>
        </div>

        {!canCollect && !cashierStatus.isPending && (
          <div className="pay-alert" role="status">
            <Info size={18} aria-hidden />
            {cashierStatus.isError ? (
              <>No se pudo verificar el turno de caja.
                <button type="button" onClick={() => void cashierStatus.refetch()}>Reintentar</button>
              </>
            ) : (
              <>Activa la caja para registrar cobros. <Link to="/dashboard">Ir al calendario</Link></>
            )}
          </div>
        )}
        {liveStatus === "unavailable" && !isError && (
          <div className="pay-alert" role="status">Sin conexión en vivo. Los adeudos se actualizan cada 30 segundos.</div>
        )}
        {isError && (
          <div className="pay-alert" role="alert">
            No se pudieron cargar las cuentas por cobrar.
            <button type="button" disabled={isFetching} onClick={() => void refetch()}>Reintentar</button>
          </div>
        )}

        {data && !isError && (
          <>
            <section className="pay-summary" aria-label="Resumen de la clínica">
              <div>
                <h2><Wallet size={18} aria-hidden />Total por cobrar</h2>
                <strong>{formatCurrency(data.total)}</strong>
                <span>Citas completadas · MXN</span>
              </div>
              <div>
                <h2><Users size={18} aria-hidden />Pacientes con adeudo</h2>
                <strong>{data.patientsCount}</strong>
              </div>
              <div>
                <h2><CalendarClock size={18} aria-hidden />Adeudo más antiguo</h2>
                <strong>{data.oldestAt ? ageLabel(data.oldestAt) : "—"}</strong>
                {data.oldestAt && <time dateTime={data.oldestAt}>{formatDate(data.oldestAt)}</time>}
              </div>
            </section>

            {data.patientsCount === 0 ? (
              <div className="pay-empty" role="status">
                <CheckCircle2 size={32} aria-hidden />
                <strong>Sin adeudos pendientes</strong>
                Todas las citas completadas están pagadas.
              </div>
            ) : (
              <section className="pay-accounts" aria-labelledby="pay-list-title">
                <div className="pay-filters">
                  <h2 id="pay-list-title">Cuentas por cobrar <span>{data.meta.total}</span></h2>
                  <div className="pay-search">
                    <Search size={17} aria-hidden />
                    <input type="search" aria-label="Buscar paciente" value={search} autoComplete="off"
                      placeholder="Buscar paciente" onChange={e => handleSearch(e.target.value)} />
                    {search && (
                      <button type="button" aria-label="Limpiar búsqueda" onClick={() => handleSearch("")}>
                        <X size={16} aria-hidden />
                      </button>
                    )}
                  </div>
                  <div className="pay-sort">
                    <ArrowDownWideNarrow size={17} aria-hidden />
                    <select aria-label="Ordenar por" value={sortBy} onChange={e => handleSort(e.target.value as ReceivablesSortBy)}>
                      <option value="oldest">Adeudo más antiguo</option>
                      <option value="amount">Mayor monto</option>
                      <option value="name">Nombre</option>
                    </select>
                  </div>
                </div>
                {!patients.length ? (
                  <div className="pay-empty" role="status">
                    <Search size={30} aria-hidden />
                    <strong>No se encontraron pacientes</strong>
                    Intenta con otro nombre.
                    <button type="button" onClick={() => handleSearch("")}>Limpiar búsqueda</button>
                  </div>
                ) : (
                  <div className="pay-list" aria-busy={isPlaceholderData}>
                    <div className="pay-row pay-columns" aria-hidden="true">
                      <span>Paciente</span><span>Citas con saldo</span><span>Adeudo desde</span><span>Saldo pendiente</span>
                    </div>
                    {patients.map(patient => (
                      <PatientRow key={patient.patientId} patient={patient} disabled={!canCollect || isPlaceholderData}
                        onCollect={() => setCollect({ id: patient.patientId, name: patient.patientName })} />
                    ))}
                    <footer className="pay-footer">
                      <span role="status">
                        {isPlaceholderData ? "Actualizando lista…" : (
                          <>{range} de {data.meta.total} {data.meta.total === 1 ? "paciente" : "pacientes"}</>
                        )}
                      </span>
                      {lastPage > 1 && (
                        <nav aria-label="Paginación de pacientes con adeudo">
                          <button type="button" aria-label="Anterior" disabled={currentPage <= 1 || isFetching}
                            onClick={() => setPage(currentPage - 1)}><ChevronLeft size={17} aria-hidden /></button>
                          {pages.map(number => (
                            <button key={number} type="button" aria-current={currentPage === number ? "page" : undefined}
                              disabled={isFetching} onClick={() => setPage(number)}>{number}</button>
                          ))}
                          <span>Página {currentPage} de {lastPage}</span>
                          <button type="button" aria-label="Siguiente" disabled={currentPage >= lastPage || isFetching}
                            onClick={() => setPage(currentPage + 1)}><ChevronRight size={17} aria-hidden /></button>
                        </nav>
                      )}
                    </footer>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>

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

function ageLabel(iso: string) {
  const days = daysSince(iso);
  return days === 0 ? "Menos de 1 día" : days === 1 ? "1 día" : days + " días";
}

function PatientRow({ patient, disabled, onCollect }: {
  patient: ReceivablePatient;
  disabled: boolean;
  onCollect: () => void;
}) {
  return (
    <article className="pay-row pay-account">
      <h3><span aria-hidden>{getInitials(patient.patientName)}</span>{patient.patientName}</h3>
      <div className="pay-visits">
        <span className="pay-mobile-label">Citas con saldo</span>
        {patient.appointmentsCount} {patient.appointmentsCount === 1 ? "cita" : "citas"}
      </div>
      <div className="pay-age">
        <span className="pay-mobile-label">Adeudo desde</span>
        <time dateTime={patient.oldestAt}>{formatDate(patient.oldestAt)}</time>
        <small>{ageLabel(patient.oldestAt)}</small>
      </div>
      <div className="pay-amount">
        <span className="pay-mobile-label">Saldo pendiente</span>
        <strong>{formatCurrency(patient.balance)}</strong>
      </div>
      <button type="button" className="pay-collect" disabled={disabled} onClick={onCollect}
        aria-label={"Cobrar a " + patient.patientName}>
        <CircleDollarSign size={17} aria-hidden /> Cobrar
      </button>
    </article>
  );
}
