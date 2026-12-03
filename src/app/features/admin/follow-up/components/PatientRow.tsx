
import {
  formatDate,
  formatTimeSince,
  urgencyClass,
} from '../utils/FollowupUtils';

import type {
  PendingPatient,
  FollowupOutcome,
  FollowupStatus,
} from '../types/FollowupTypes';

import '../css/PatientRow.css';

interface PatientRowProps {
  patient: PendingPatient;
  onFollowUp: (patient: PendingPatient) => void;
}

const outcomeLabels: Record<FollowupOutcome, string> = {
  contacted: 'Contactado',
  no_answer: 'No contestó',
  scheduled: 'Cita programada',
  declined: 'Rechazó continuar',
  wrong_number: 'Número incorrecto',
};

const followupStatusConfig: Record<
  FollowupStatus,
  { label: string; className: string }
> = {
  new: {
    label: 'Sin contactar',
    className: 'sg-followup-status--new',
  },
  recent: {
    label: 'Contactado recientemente',
    className: 'sg-followup-status--contacted',
  },
  pending: {
    label: 'Seguimiento pendiente',
    className: 'sg-followup-status--pending',
  },
  overdue: {
    label: 'Seguimiento vencido',
    className: 'sg-followup-status--overdue',
  },
};

export default function PatientRow({
  patient: p,
  onFollowUp,
}: PatientRowProps) {
  const patientName =
    [p.first_name, p.last_name].filter(Boolean).join(' ') ||
    'Paciente sin nombre';

  const hasContact = Boolean(p.last_contact_at);

  // El estado lo determina directamente el backend.
  const status = followupStatusConfig[p.followup_status] ??
    followupStatusConfig.new;

  return (
    <li className={`sg-row ${urgencyClass(p.days_since_last_visit)}`}>
      {/* Información del paciente */}
      <div className="sg-patient">
        <div className="sg-patient-avatar" aria-hidden="true">
          {patientName.charAt(0).toUpperCase()}
        </div>

        <div className="sg-patient-info">
          <strong className="sg-patient-name">
            {patientName}
          </strong>

          <span className="sg-patient-phone">
            {p.phone || 'Sin teléfono registrado'}
          </span>
        </div>
      </div>

      {/* Última atención */}
      <div className="sg-section sg-last">
        <span className="sg-label">Última atención</span>

        <strong className="sg-time">
          Hace {formatTimeSince(p.days_since_last_visit)}
        </strong>

        <span className="sg-detail">
          {formatDate(p.last_attended_at)}
        </span>
      </div>

      {/* Tratamiento */}
      <div className="sg-section sg-treatment">
        <span className="sg-label">Último tratamiento</span>

        <span className="sg-treatment-name">
          {p.last_treatment || 'Sin tratamiento registrado'}
        </span>
      </div>

      {/* Estado del seguimiento */}
      <div className="sg-section sg-followup">
        <span className="sg-label">Estado del seguimiento</span>

        <span
          className={`sg-followup-status ${status.className}`}
        >
          {status.label}
        </span>

        {hasContact && (
          <span className="sg-detail">
            Último contacto: {formatDate(p.last_contact_at!)}
          </span>
        )}

        {p.scheduled_followup_at && (
          <span className="sg-detail">
            Próximo contacto: {formatDate(p.scheduled_followup_at)}
          </span>
        )}

        {p.last_outcome && (
          <span className="sg-detail">
            Resultado: {outcomeLabels[p.last_outcome]}
          </span>
        )}
      </div>

      {/* Acción */}
      <div className="sg-actions">
        <button
          type="button"
          className="sg-btn sg-btn-primary"
          onClick={() => onFollowUp(p)}
          aria-label={`Ver seguimiento de ${patientName}`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
            <path d="M8 10h8" />
            <path d="M8 14h5" />
          </svg>

          <span>Ver seguimiento</span>
        </button>
      </div>
    </li>
  );
}
