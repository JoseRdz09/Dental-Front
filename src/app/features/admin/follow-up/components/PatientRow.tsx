import { useState } from 'react';

import {
  formatDate,
  formatTimeSince,
  urgencyClass,
} from '../utils/FollowupUtils';

import type {
  PendingPatient,
  FollowupOutcome,
  WhatsAppTemplate,
} from '../types/FollowupTypes';

import WhatsAppTemplateModal from './WhatsAppTemplateModal';

import '../css/PatientRow.css';

interface PatientRowProps {
  patient: PendingPatient;
  onFollowUp: (patient: PendingPatient) => void;
  onWhatsApp: (patient: PendingPatient, templateId?: number) => void;
  templates: WhatsAppTemplate[];
  templatesLoading: boolean;
  whatsappEnabled: boolean;
  whatsappLoading?: boolean;
  clinicName: string;
}

const outcomeLabels: Record<FollowupOutcome, string> = {
  contacted: 'Contactado',
  no_answer: 'No contestó',
  scheduled: 'Cita programada',
  declined: 'Rechazó continuar',
  wrong_number: 'Número incorrecto',
};

export default function PatientRow({
  patient: p,
  onFollowUp,
  onWhatsApp,
  templates,
  templatesLoading,
  whatsappEnabled,
  whatsappLoading = false,
  clinicName,
}: PatientRowProps) {
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  const patientName =
    [p.first_name, p.last_name].filter(Boolean).join(' ') ||
    'Paciente sin nombre';

  const hasContact = Boolean(p.last_contact_at);
  const canWhatsApp = Boolean(p.phone) && !p.do_not_contact;

  const followupDate = p.scheduled_followup_at
    ? new Date(p.scheduled_followup_at)
    : null;

  const isFollowupOverdue =
    followupDate !== null &&
    !Number.isNaN(followupDate.getTime()) &&
    followupDate.getTime() <= Date.now();

  const statusLabel = !hasContact
    ? 'Sin contactar'
    : isFollowupOverdue
      ? 'Seguimiento vencido'
      : p.last_outcome
        ? outcomeLabels[p.last_outcome]
        : 'Contactado';

  const statusClass = !hasContact
    ? 'sg-followup-status--new'
    : isFollowupOverdue
      ? 'sg-followup-status--overdue'
      : 'sg-followup-status--contacted';

  const whatsappTitle = p.do_not_contact
    ? 'El paciente pidió no ser contactado'
    : !p.phone
      ? 'Sin teléfono registrado'
      : undefined;
      

  return (
    <li className={`sg-row ${urgencyClass(p.days_since_last_visit)}`}>
      {/* Información del paciente */}
      <div className="sg-patient">
        <div className="sg-patient-avatar" aria-hidden="true">
          {patientName.charAt(0).toUpperCase()}
        </div>

        <div className="sg-patient-info">
          <strong className="sg-patient-name">{patientName}</strong>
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

        <span className={`sg-followup-status ${statusClass}`}>
          {statusLabel}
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
      </div>

      
      {/* ACCIONES */}
      <div className="sg-actions">
        {whatsappEnabled && <button
          type="button"
          className="sg-btn sg-btn-whatsapp"
          disabled={!canWhatsApp || whatsappLoading || (!templatesLoading && templates.length === 0)}
          onClick={() => setShowWhatsAppModal(true)}
          title={
            whatsappTitle ||
            (!templatesLoading && templates.length === 0
              ? 'No hay plantillas disponibles'
              : 'Seleccionar mensaje de WhatsApp')
          }
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12.04 2C6.52 2 2.02 6.5 2.02 12.02c0 1.77.46 3.49 1.34 5.02L2 22l5.1-1.34a10 10 0 0 0 4.94 1.26h.01c5.52 0 10.02-4.5 10.02-10.02A10 10 0 0 0 12.04 2Zm0 18.23h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.03.8.81-2.95-.2-.31a8.2 8.2 0 1 1 6.91 3.79Z" />
          </svg>

          <span>WhatsApp</span>
        </button>}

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

      {/* WHATSAPP MODAL */}
      {whatsappEnabled && showWhatsAppModal && (
        <WhatsAppTemplateModal
          patient={p}
          templates={templates}
          templatesLoading={templatesLoading}
          clinicName={clinicName}
          loading={whatsappLoading}
          onClose={() => setShowWhatsAppModal(false)}
          onSend={(selectedTemplateId) => {
            onWhatsApp(p, selectedTemplateId);
            setShowWhatsAppModal(false);
          }}
        />
      )}

    </li>
  );
}
