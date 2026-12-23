import { useFollowUps } from '../hooks/useFollowUps';
import { useFollowupWhatsApp } from '../hooks/useFollowupWhatsApp';
import { usePlanAccess } from '../../../plan-access/hooks/usePlanAccess';
import { useWhatsAppTemplates } from '../hooks/useWhatsAppTemplates';
import LoadingScreen from '../../../../../assets/shared/components/LoadingScreen';
import LoadingScreenMin from '../../../../../assets/shared/components/LoadingScreenMin';
import PatientRow from './PatientRow';

import type {
  ContactPeriod,
  PendingPatient,
} from '../types/FollowupTypes';

import { PAGE_SIZE } from '../constants/FollowupConstants';

import '../css/PendingFollowUps.css';

interface PendingFollowUpsProps {
  contactPeriod: ContactPeriod | undefined;
  onContactPeriodChange: (period: ContactPeriod | undefined) => void;
  onFollowUp: (patient: PendingPatient) => void;
}

const FILTERS: {
  value: ContactPeriod | undefined;
  label: string;
}[] = [
  { label: 'Sin contactar', value: 'never' },
  { label: 'Hace más de 30 días', value: 'older_30_days' },
  { label: 'Últimos 30 días', value: 'last_30_days' },
  { label: 'Últimos 7 días', value: 'last_7_days' },
  { label: 'Hoy', value: 'today' },
  { label: 'Todos', value: undefined },
];

const EMPTY_MESSAGES: Record<
  string,
  { title: string; description: string }
> = {
  today: {
    title: 'Sin seguimientos de hoy',
    description:
      'Todavía no se han registrado contactos durante el día de hoy.',
  },
  last_7_days: {
    title: 'Sin seguimientos recientes',
    description:
      'No hay pacientes cuyo último contacto haya sido durante los últimos 7 días.',
  },
  last_30_days: {
    title: 'Sin pacientes en este periodo',
    description:
      'No hay pacientes cuyo último contacto haya sido entre 8 y 30 días atrás.',
  },
  older_30_days: {
    title: 'Sin seguimientos antiguos',
    description:
      'No hay pacientes cuyo último contacto tenga más de 30 días.',
  },
  never: {
    title: 'Todos tienen un contacto registrado',
    description:
      'No hay pacientes pendientes de su primer contacto.',
  },
  all: {
    title: 'Todo está al día',
    description:
      'No hay pacientes pendientes de seguimiento. Cuando alguien necesite atención aparecerá aquí.',
  },
};

export default function PendingFollowUps({
  contactPeriod,
  onContactPeriodChange,
  onFollowUp,
}: PendingFollowUpsProps) {
  const {
    items,
    total,
    loading,
    fetching,
    isPlaceholderData,
    error,
    page,
    setPage,
    totalPages,
    reload,
  } = useFollowUps(contactPeriod);

  // Plantillas de WhatsApp de la clínica activa (cacheadas con TanStack Query)
  const { data: planAccess } = usePlanAccess();
  const whatsappEnabled = planAccess?.modules.whatsapp === true;
  const {
    templates,
    clinicName,
    loading: templatesLoading,
  } = useWhatsAppTemplates('follow_up', whatsappEnabled);

  // Al abrir WhatsApp se abre el formulario de seguimiento del paciente
  const {
    open: openWhatsApp,
    loadingId,
    error: whatsappError,
  } = useFollowupWhatsApp((patient) => onFollowUp(patient));

  const handleFilterChange = (period: ContactPeriod | undefined) => {
    if (period === contactPeriod) return;

    setPage(1);
    onContactPeriodChange(period);
  };

  const goToPage = (nextPage: number) => {
    if (
      nextPage < 1 ||
      nextPage > totalPages ||
      nextPage === page ||
      fetching
    ) {
      return;
    }

    setPage(nextPage);
  };

  const visiblePages = (): (number | '...')[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | '...')[] = [];
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);

    pages.push(1);

    if (start > 2) pages.push('...');

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < totalPages - 1) pages.push('...');

    pages.push(totalPages);

    return pages;
  };

  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, total);

  const emptyMessage = EMPTY_MESSAGES[contactPeriod ?? 'all'];

  return (
    <div className="sg-pending">
      <div className="sg-list-header">
        <div>
          <h2>
            <span className="sg-title-primary">Pacientes</span>{' '}
            <span className="sg-title-accent">pendientes</span>
          </h2>
          <span>Pacientes que necesitan seguimiento</span>
        </div>

        {!loading && !isPlaceholderData && !error && (
          <div className="sg-total">
            <span className="sg-total-number">{total}</span>
            <span className="sg-total-label">Pacientes</span>
          </div>
        )}
      </div>

      <div className="sg-contact-filters">
        <span className="sg-filter-label">
          Fecha del último contacto
        </span>

        <div
          className="sg-filter-options"
          role="group"
          aria-label="Filtrar por fecha del último contacto"
        >
          {FILTERS.map((filter) => {
            const active = filter.value === contactPeriod;

            return (
              <button
                key={filter.value ?? 'all'}
                type="button"
                className={`sg-filter ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => handleFilterChange(filter.value)}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {whatsappError && (
        <div className="sg-error" role="alert">
          <div className="sg-error-content">
            <span className="sg-error-icon">!</span>
            <div>
              <strong>No se pudo abrir WhatsApp</strong>
              <p>{whatsappError}</p>
            </div>
          </div>
        </div>
      )}

      {error ? (
        <div className="sg-error" role="alert">
          <div className="sg-error-content">
            <span className="sg-error-icon">!</span>

            <div>
              <strong>No se pudieron cargar los pacientes</strong>
              <p>{error}</p>
            </div>
          </div>

          <button
            type="button"
            className="sg-retry"
            onClick={() => void reload()}
          >
            Reintentar
          </button>
        </div>
      ) : loading ? (
        <LoadingScreen variant="section" />
      ) : isPlaceholderData ? (
        <LoadingScreenMin variant="section" />
      ) : (
        <>
          <ul className={`sg-list ${fetching ? 'loading' : ''}`}>
            {items.length === 0 ? (
              <li className="sg-empty">
                <div className="sg-empty-icon">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 7v5h-5" />
                    <path d="M4 17v-5h5" />
                    <path d="M5.6 9a7 7 0 0 1 11.5-2L20 12" />
                    <path d="M4 12l2.9 5a7 7 0 0 0 11.5-2" />
                  </svg>
                </div>

                <h3>{emptyMessage.title}</h3>
                <p>{emptyMessage.description}</p>
              </li>
            ) : (
              items.map((patient) => (
                <PatientRow
                  key={patient.patient_id}
                  patient={patient}
                  templates={templates}
                  templatesLoading={templatesLoading}
                  clinicName={clinicName}
                  whatsappEnabled={whatsappEnabled}
                  whatsappLoading={loadingId === patient.patient_id}
                  onWhatsApp={openWhatsApp}
                  onFollowUp={onFollowUp}
                />
              ))
            )}
          </ul>

          {items.length > 0 && (
            <footer className="sg-footer">
              <span className="sg-results">
                Mostrando <strong>{startItem}-{endItem}</strong> de{' '}
                <strong>{total}</strong> pacientes
              </span>

              {totalPages > 1 && (
                <nav
                  className="sg-pager"
                  aria-label="Paginación de pacientes"
                >
                  <button
                    type="button"
                    className="sg-page-arrow"
                    disabled={page <= 1 || fetching}
                    onClick={() => goToPage(page - 1)}
                    aria-label="Página anterior"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>

                  {visiblePages().map((p, index) =>
                    p === '...' ? (
                      <span
                        className="sg-page-dots"
                        key={`dots-${index}`}
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        type="button"
                        key={p}
                        className={`sg-page-number ${
                          page === p ? 'active' : ''
                        }`}
                        disabled={fetching}
                        onClick={() => goToPage(p)}
                        aria-current={page === p ? 'page' : undefined}
                      >
                        {p}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    className="sg-page-arrow"
                    disabled={page >= totalPages || fetching}
                    onClick={() => goToPage(page + 1)}
                    aria-label="Página siguiente"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>
                </nav>
              )}
            </footer>
          )}
        </>
      )}
    </div>
  );
}
