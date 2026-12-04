import { TAB_CONFIG } from '../constants/NotificationsConstants';
import type { Meta, NotificationRow, TabKey } from '../types/NotificationsTypes';
import {
  buildTemplateVars,
  formatContactCount,
  formatContacted,
  formatDateTime,
  formatRemaining,
  getInitials,
} from '../utils/NotificationsUtils';
import { NotificationEmpty } from './NotificationStates';
import { WhatsAppButton } from './WhatsAppButton';

const STATUS: Record<TabKey, { className: string; label: string }> = {
  confirmations: { className: 'sg-followup-status--pending', label: 'Pendiente de confirmación' },
  reminders: { className: 'sg-followup-status--contacted', label: 'Confirmada' },
  unconfirmed: { className: 'sg-followup-status--overdue', label: 'Sin respuesta' },
};

type RowProps = {
  tab: TabKey;
  row: NotificationRow;
  timezone: string;
  onSent: () => void;
};

function Row({ tab, row, timezone, onSent }: RowProps) {
  const config = TAB_CONFIG[tab];
  const status = STATUS[tab];
  const { date, time } = formatDateTime(row.start_at, timezone);
  const contacts = tab === 'reminders' ? row.reminder_contacts : row.confirmation_contacts;

  return (
    <li className={`sg-row ${row.is_urgent ? 'sg-urgency-high' : ''}`}>
      <div className="sg-patient">
        <div className="sg-patient-avatar" aria-hidden="true">
          {getInitials(row.patient.name)}
        </div>
        <div className="sg-patient-info">
          <span className="sg-patient-name">{row.patient.name ?? 'Sin nombre'}</span>
          <span className="sg-patient-phone">{row.patient.phone ?? 'Sin teléfono'}</span>
        </div>
      </div>

      <div className="sg-section">
        <span className="sg-label">Fecha y hora</span>
        <span className="sg-time sg-capitalize">{date}</span>
        <span className="sg-detail">
          {time} h
          {tab === 'unconfirmed' && (
            <>
              {' · '}
              <span className={row.is_urgent ? 'sg-detail--urgent' : undefined}>
                {formatRemaining(row.minutes_until)}
                {row.is_urgent && ' · Urgente'}
              </span>
            </>
          )}
        </span>
      </div>

      <div className="sg-section">
        <span className="sg-label">Dentista</span>
        <span className="sg-treatment-name">{row.dentist?.name ?? 'Sin asignar'}</span>
      </div>

      <div className="sg-section sg-followup">
        <span className="sg-label">Estado</span>
        <span className={`sg-followup-status ${status.className}`}>{status.label}</span>
        <span className="sg-detail">
          {formatContacted(row.last_contacted_at, timezone)}
          {contacts > 0 && ` · ${formatContactCount(contacts)}`}
        </span>
      </div>

      <div className="sg-actions">
        <WhatsAppButton
          patientId={row.patient.id}
          patientName={row.patient.name}
          variables={buildTemplateVars(row, timezone)}
          appointmentId={row.appointment_id}
          category={config.category}
          label={config.action}
          disabled={!row.patient.has_whatsapp}
          disabledReason="El paciente no tiene un teléfono válido"
          onSent={onSent}
        />
      </div>
    </li>
  );
}

type Props = {
  tab: TabKey;
  rows: NotificationRow[];
  meta: Meta | null;
  refreshing: boolean;
  onSent: () => void;
};

export function NotificationList({ tab, rows, meta, refreshing, onSent }: Props) {
  if (rows.length === 0) return <NotificationEmpty tab={tab} />;

  return (
    <ul className={`sg-list ${refreshing ? 'is-refreshing' : ''}`}>
      {rows.map((row) => (
        <Row
          key={row.appointment_id}
          tab={tab}
          row={row}
          timezone={meta?.timezone ?? 'UTC'}
          onSent={onSent}
        />
      ))}
    </ul>
  );
}
