
import { useEffect, useState, type FormEvent } from 'react';
import LoadingScreenMin from '../../../../../assets/shared/components/LoadingScreenMin';

import { useFollowUpHistory } from '../hooks/useFollowUpHistory';
import { useRegisterFollowUp } from '../hooks/useRegisterFollowUp';

import { formatDate, formatTimeSince } from '../utils/FollowupUtils';

import '../css/ContactModal.css';

import type {
  CreateFollowupPayload,
  PendingPatient,
} from '../types/FollowupTypes';

interface ContactModalProps {
  patient: PendingPatient;
  onClose: () => void;
  onSaved: () => void;
}

type FollowupMode = 'none' | 'date' | 'days';

function getTodayLocalDate(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function ContactModal({
  patient,
  onClose,
  onSaved,
}: ContactModalProps) {
  const [channel, setChannel] = useState<'whatsapp' | 'call'>('whatsapp');

  const [outcome, setOutcome] =
    useState<CreateFollowupPayload['outcome']>('contacted');

  const [notes, setNotes] = useState('');

  const [followupMode, setFollowupMode] =
    useState<FollowupMode>('none');

  const [nextFollowupAt, setNextFollowupAt] = useState('');
  const [remindInDays, setRemindInDays] = useState('7');

  const [doNotContact, setDoNotContact] = useState(false);

  const historyQuery = useFollowUpHistory(patient.patient_id);
  const contacts = historyQuery.data?.contacts ?? [];

  const {
    submitAsync,
    saving,
    error,
    reset,
  } = useRegisterFollowUp(onSaved);

  const patientName = [patient.first_name, patient.last_name]
    .filter(Boolean)
    .join(' ') || 'Paciente';

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    const cleanNotes = notes.trim();

    const payload: CreateFollowupPayload = {
      patient_id: patient.patient_id,
      channel,
      outcome,
      notes: cleanNotes || null,
      do_not_contact: doNotContact,
    };

    if (followupMode === 'date') {
      if (!nextFollowupAt) return;

      payload.next_followup_at = nextFollowupAt;
    }

    if (followupMode === 'days') {
      const days = Number(remindInDays);

      if (!Number.isInteger(days) || days < 1 || days > 365) {
        return;
      }

      payload.remind_in_days = days;
    }

    try {
      await submitAsync(payload);
      setNotes('');
    } catch {
      // El error se muestra mediante el estado de la mutación.
    }
  };

  const CHANNEL_LABELS = {
    whatsapp: 'WhatsApp',
    call: 'Llamada telefónica',
  };

  const OUTCOME_LABELS = {
    contacted: 'Se logró contactar',
    no_answer: 'No contestó',
    scheduled: 'Agendó una cita',
    declined: 'Rechazó el servicio',
    wrong_number: 'Número equivocado',
  };

  return (
    <div
      className="sg-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <form
        className="sg-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sg-modal-title"
        onSubmit={handleSubmit}
      >
        {/* ENCABEZADO */}
        <header className="sg-modal-header">
          <div>
            <span className="sg-eyebrow">
              BITÁCORA DEL PACIENTE
            </span>

            <h2 id="sg-modal-title">{patientName}</h2>

            <p className="hint">
              {patient.phone || 'Sin teléfono registrado'}
            </p>
          </div>

          <button
            type="button"
            className="sg-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar"
          >
            ×
          </button>
        </header>

        {/* INFORMACIÓN DEL PACIENTE */}
        <div className="sg-patient-summary">
          <div>
            <span>Última cita</span>
            <strong>
              {formatDate(patient.last_attended_at)}
            </strong>
          </div>

          <div>
            <span>Tiempo sin asistir</span>
            <strong>
              {formatTimeSince(patient.days_since_last_visit)}
            </strong>
          </div>
        </div>

        {/* REGISTRO DEL CONTACTO */}
        <section className="sg-form-section">
          <div className="sg-section-heading">
            <h3>Registrar contacto</h3>
            <span>Información del seguimiento</span>
          </div>

          <div className="sg-field">
            <label htmlFor="followup-channel">
              Canal de contacto
            </label>

            <select
              id="followup-channel"
              value={channel}
              onChange={(event) => {
                setChannel(event.target.value as 'whatsapp' | 'call');
                reset();
              }}
              disabled={saving}
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="call">Llamada telefónica</option>
            </select>
          </div>

          <div className="sg-field">
            <label htmlFor="followup-outcome">
              Resultado del contacto
            </label>

            <select
              id="followup-outcome"
              value={outcome}
              onChange={(event) => {
                setOutcome(
                  event.target.value as CreateFollowupPayload['outcome']
                );
                reset();
              }}
              disabled={saving}
            >
              <option value="contacted">Se logró contactar</option>
              <option value="no_answer">No contestó</option>
              <option value="scheduled">Agendó una cita</option>
              <option value="declined">Rechazó el servicio</option>
              <option value="wrong_number">Número equivocado</option>
            </select>
          </div>

          <div className="sg-field">
            <label htmlFor="followup-notes">
              Notas y observaciones
            </label>

            <textarea
              id="followup-notes"
              rows={4}
              maxLength={2000}
              placeholder="Describe qué sucedió durante el contacto, acuerdos, dudas o motivos del paciente..."
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                if (error) reset();
              }}
              disabled={saving}
            />

            <div className="sg-comment-footer">
              <span>
                Información relevante para futuros contactos.
              </span>

              <span>{notes.length}/2000</span>
            </div>
          </div>
        </section>

        {/* PRÓXIMO SEGUIMIENTO */}
        <section className="sg-form-section">
          <div className="sg-section-heading">
            <h3>Próximo seguimiento</h3>
            <span>¿Cuándo debemos volver a contactar?</span>
          </div>

          <div className="sg-field">
            <label htmlFor="followup-mode">
              Recordatorio
            </label>

            <select
              id="followup-mode"
              value={followupMode}
              onChange={(event) => {
                setFollowupMode(event.target.value as FollowupMode);
                setNextFollowupAt('');
                setRemindInDays('7');
                reset();
              }}
              disabled={saving}
            >
              <option value="none">Sin recordatorio</option>
              <option value="date">Elegir una fecha exacta</option>
              <option value="days">Dentro de ciertos días</option>
            </select>
          </div>

          {followupMode === 'date' && (
            <div className="sg-field">
              <label htmlFor="next-followup-date">
                Fecha para volver a contactar
              </label>

              <input
                id="next-followup-date"
                type="date"
                min={getTodayLocalDate()}
                value={nextFollowupAt}
                onChange={(event) => setNextFollowupAt(event.target.value)}
                required
                disabled={saving}
              />
            </div>
          )}

          {followupMode === 'days' && (
            <div className="sg-field">
              <label htmlFor="remind-in-days">
                ¿Dentro de cuántos días?
              </label>

              <input
                id="remind-in-days"
                type="number"
                min={1}
                max={365}
                step={1}
                value={remindInDays}
                onChange={(event) => setRemindInDays(event.target.value)}
                required
                disabled={saving}
              />

              <span className="sg-field-hint">
                Puedes establecer entre 1 y 365 días.
              </span>
            </div>
          )}
        </section>

        {/* EXCLUSIÓN DE SEGUIMIENTO */}
        <section className="sg-contact-warning">
          <label className="sg-checkbox-label">
            <input
              type="checkbox"
              checked={doNotContact}
              onChange={(event) => {
                setDoNotContact(event.target.checked);
                reset();
              }}
              disabled={saving}
            />

            <span>
              <strong>No volver a contactar a este paciente</strong>
              <small>
                Excluirlo de futuros seguimientos.
              </small>
            </span>
          </label>
        </section>

        {/* ERRORES */}
        {(error || historyQuery.error) && (
          <p className="sg-error" role="alert">
            {error || 'No se pudo cargar el historial de seguimiento.'}
          </p>
        )}

        {/* ACCIONES */}
        <div className="sg-modal-actions">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
          >
            Cerrar
          </button>

          <button
            type="submit"
            className="primary"
            disabled={
              saving ||
              (followupMode === 'date' && !nextFollowupAt) ||
              (followupMode === 'days' &&
                (!Number.isInteger(Number(remindInDays)) ||
                  Number(remindInDays) < 1 ||
                  Number(remindInDays) > 365))
            }
          >
            {saving ? 'Guardando...' : 'Guardar seguimiento'}
          </button>
        </div>
        
        {/* HISTORIAL */}
        <section className="sg-history">
          <div className="sg-history-header">
            <h3>Historial de seguimiento</h3>
            <span>{contacts.length} registros</span>
          </div>

          {historyQuery.isPending ? (
            <LoadingScreenMin variant="section" />
          ) : historyQuery.isError ? (
            <p className="hint">
              No se pudo consultar el historial.
              <button
                type="button"
                onClick={() => void historyQuery.refetch()}
              >
                Reintentar
              </button>
            </p>
          ) : contacts.length === 0 ? (
            <div className="sg-history-empty">
              <p>
                Este paciente todavía no tiene seguimientos registrados.
              </p>
            </div>
          ) : (
            <ul className="sg-history-list">
              {contacts.map((record) => (
                <li key={record.id} className="sg-history-item">
                  <div className="sg-history-date">
                    <span>{formatDate(record.contacted_at)}</span>
                  </div>

                  <div className="sg-history-content">
                    <div className="sg-history-meta">
                      <strong>
                        {OUTCOME_LABELS[record.outcome]}
                      </strong>

                      <span>
                        {CHANNEL_LABELS[record.channel]}
                      </span>
                    </div>

                    {record.notes && (
                      <p>{record.notes}</p>
                    )}

                    {record.next_followup_at && (
                      <small>
                        Próximo seguimiento:{' '}
                        {formatDate(record.next_followup_at)}
                      </small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

      </form>
    </div>
  );
}
