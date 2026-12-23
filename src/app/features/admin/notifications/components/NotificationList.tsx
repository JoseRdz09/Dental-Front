import { usePlanAccess } from '../../../plan-access/hooks/usePlanAccess';
import { TAB_CONFIG } from '../constants/NotificationsConstants';
import type { Meta, NotificationRow, TabKey } from '../types/NotificationsTypes';
import {
  buildTemplateVars,
  formatAgo,
  formatContactCount,
  formatContacted,
  formatDateTime,
  formatRemaining,
  getInitials,
} from '../utils/NotificationsUtils';
import { NotificationEmpty } from './NotificationStates';
import { WhatsAppButton } from './WhatsAppButton';
import '../css/NotificationList.css';

type Status = { className: string; label: string };

const SENT = 'sg-followup-status--contacted';

const STATUS_BY_TAB: Record<TabKey, { sent: Status; notSent: Status }> = {
  pending: {
    sent: { className: SENT, label: 'Confirmación solicitada' },
    notSent: { className: 'sg-followup-status--pending', label: 'Pendiente de confirmación' },
  },
  confirmed: {
    sent: { className: SENT, label: 'Recordatorio enviado' },
    notSent: { className: 'sg-followup-status--confirmed', label: 'Confirmada' },
  },
  completed: {
    sent: { className: SENT, label: 'Agradecimiento enviado' },
    notSent: { className: 'sg-followup-status--confirmed', label: 'Completada' },
  },
  cancelled: {
    sent: { className: SENT, label: 'Invitación enviada' },
    notSent: { className: 'sg-followup-status--pending', label: 'Cancelada' },
  },
};

function getStatus(tab: TabKey, contacts: number): Status {
  const status = STATUS_BY_TAB[tab];
  return contacts > 0 ? status.sent : status.notSent;
}

type RowProps = {
  tab: TabKey;
  row: NotificationRow;
  timezone: string;
  whatsappEnabled: boolean;
  onSent: () => void;
};

function Row({ tab, row, timezone, whatsappEnabled, onSent }: RowProps) {
  const config = TAB_CONFIG[tab];
  const { date, time } = formatDateTime(row.start_at, timezone);

  const contacts = row.contacts ?? 0;
  const lastContactAt = row.last_contact_at;
  const status = getStatus(tab, contacts);
  const ago = formatAgo(lastContactAt);
  const showRemaining = tab === 'pending' || tab === 'confirmed';

  return (
    <li className={`sg-row nt-row ${row.is_urgent ? 'sg-urgency-high' : ''}`}>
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
          {showRemaining && row.minutes_until >= 0 && (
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
        <span className="sg-label">Seguimiento</span>
        <span className={`sg-followup-status ${status.className}`}>{status.label}</span>

        {contacts > 0 ? (
          <>
            <span className="sg-detail">
              Contactado: {formatContacted(lastContactAt, timezone)}
              {ago && ` (${ago})`}
            </span>
            <span className="sg-detail">{formatContactCount(contacts)}</span>
          </>
        ) : (
          <span className="sg-detail">Aún no contactado</span>
        )}
      </div>

      {whatsappEnabled && <div className="sg-actions">
        <WhatsAppButton
          patientId={row.patient.id}
          patientName={row.patient.name}
          variables={buildTemplateVars(row, timezone)}
          appointmentId={row.appointment_id}
          category={config.category}
          label={contacts > 0 ? 'Volver a contactar' : config.action}
          disabled={!row.patient.has_whatsapp}
          disabledReason="El paciente no tiene un teléfono válido"
          onSent={onSent}
        />
      </div>}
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
  const { data: planAccess } = usePlanAccess();
  if (rows.length === 0) return <NotificationEmpty tab={tab} />;

  return (
    <ul className={`sg-list nt-list ${refreshing ? 'is-refreshing' : ''}`}>
      {rows.map((row) => (
        <Row
          key={row.appointment_id}
          tab={tab}
          row={row}
          timezone={meta?.timezone ?? 'UTC'}
          whatsappEnabled={planAccess?.modules.whatsapp === true}
          onSent={onSent}
        />
      ))}
    </ul>
  );
}
