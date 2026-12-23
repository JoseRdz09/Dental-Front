
import { useState } from 'react';
import LoadingScreen from '../../../../../assets/shared/components/LoadingScreen';
import LoadingScreenMin from '../../../../../assets/shared/components/LoadingScreenMin';

import { useContactedFollowUps } from '../hooks/useContactedFollowUps';

import type {
  FollowupChannel,
  FollowupOutcome,
} from '../types/FollowupTypes';

import '../css/FollowUpHistory.css';

const PAGE_SIZE = 10;

const outcomeLabels: Record<FollowupOutcome, string> = {
  contacted: 'Contactado',
  no_answer: 'Sin respuesta',
  scheduled: 'Cita programada',
  declined: 'No interesado',
  wrong_number: 'Número incorrecto',
};

const channelLabels: Record<FollowupChannel, string> = {
  whatsapp: 'WhatsApp',
  call: 'Llamada',
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

export default function FollowUpHistory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const {
    data,
    isLoading,
    isError,
    isFetching,
    isPlaceholderData,
  } = useContactedFollowUps({
    page,
    limit: PAGE_SIZE,
    search: search.trim() || undefined,
  });

  const patients = data?.data ?? [];
  const total = data?.total ?? 0;
  const lastPage = data?.last_page ?? 1;

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <section className="sfh">
      <header className="sfh-header">
        <div>
          <h2>Seguimiento realizado</h2>
          <p>Consulta el registro de los pacientes contactados.</p>
        </div>

        <span className="sfh-total">
          {total} registros
        </span>
      </header>

      <div className="sfh-toolbar">
        <input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Buscar paciente..."
          aria-label="Buscar paciente contactado"
        />
      </div>

      {isLoading ? (
        <LoadingScreen variant="section" />
      ) : isPlaceholderData ? (
        <LoadingScreenMin variant="section" />
      ) : isError ? (
        <div className="sfh-state sfh-error">
          No fue posible cargar los seguimientos.
        </div>
      ) : patients.length === 0 ? (
        <div className="sfh-empty">
          <h3>No hay seguimientos registrados</h3>
          <p>
            Los pacientes que hayan sido contactados aparecerán aquí.
          </p>
        </div>
      ) : (
        <>
          <div className="sfh-list">
            {patients.map((patient) => (
              <article className="sfh-item" key={patient.id}>
                <div className="sfh-patient">
                  <h3>
                    {patient.first_name} {patient.last_name}
                  </h3>

                  <span>
                    {patient.phone || 'Sin teléfono'}
                  </span>
                </div>

                <div className="sfh-information">
                  <span className="sfh-date">
                    {formatDate(patient.contacted_at)}
                  </span>

                  <div className="sfh-tags">
                    <span className="sfh-tag">
                      {channelLabels[patient.channel]}
                    </span>

                    <span className="sfh-tag">
                      {outcomeLabels[patient.outcome]}
                    </span>
                  </div>

                  {patient.notes && (
                    <p className="sfh-notes">
                      {patient.notes}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          <footer className="sfh-pagination">
            <button
              type="button"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((current) => current - 1)}
            >
              Anterior
            </button>

            <span>
              Página {page} de {lastPage}
            </span>

            <button
              type="button"
              disabled={page >= lastPage || isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              Siguiente
            </button>
          </footer>
        </>
      )}
    </section>
  );
}
