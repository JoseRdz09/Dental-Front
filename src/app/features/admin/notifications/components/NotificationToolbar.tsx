import type { Filters, ReminderWindow, Summary, TabKey } from '../types/NotificationsTypes';
import '../css/NotificationToolbar.css';

const TABS: { key: TabKey; label: string; description: string }[] = [
  {
    key: 'pending',
    label: 'Pendientes',
    description: 'Citas por confirmar. Envía el mensaje para que el paciente confirme su asistencia.',
  },
  {
    key: 'confirmed',
    label: 'Confirmadas',
    description: 'Citas confirmadas. Envía un recordatorio de la fecha y hora de su cita.',
  },
  {
    key: 'completed',
    label: 'Completadas',
    description: 'Citas ya atendidas. Envía un mensaje de agradecimiento por su visita.',
  },
  {
    key: 'cancelled',
    label: 'Canceladas',
    description: 'Citas canceladas. Invita al paciente a reagendar su cita.',
  },
];

function Tabs({ active, summary, onChange }: {
  active: TabKey;
  summary: Summary | null;
  onChange: (tab: TabKey) => void;
}) {
  return (
    <div role="tablist" aria-label="Secciones de notificaciones" className="sg-tabs">
      {TABS.map((t) => {
        const badge = summary?.[t.key] ?? 0;
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={active === t.key}
            title={t.description}
            onClick={() => onChange(t.key)}
            className={`sg-tab ${active === t.key ? 'active' : ''}`}
          >
            {t.label}
            {badge > 0 && <span className="sg-tab-badge">{badge}</span>}
          </button>
        );
      })}
    </div>
  );
}

function TabDescription({ tab }: { tab: TabKey }) {
  const current = TABS.find((t) => t.key === tab);
  return current ? <p className="sg-tab-description">{current.description}</p> : null;
}

type Props = {
  tab: TabKey;
  filters: Filters;
  summary: Summary | null;
  onTabChange: (tab: TabKey) => void;
  onFiltersChange: (patch: Partial<Filters>) => void;
};

const WINDOWS: { key: ReminderWindow; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'tomorrow', label: 'Citas de mañana' },
  { key: 'upcoming', label: 'Próximas horas' },
];

export function NotificationToolbar({ tab, filters, summary, onTabChange, onFiltersChange }: Props) {
  return (
    <>
      <Tabs active={tab} summary={summary} onChange={onTabChange} />
      <TabDescription tab={tab} />

      <div className="sg-contact-filters">
        {tab === 'confirmed' && (
          <>
            <span className="sg-filter-label">Periodo</span>
            <div className="sg-filter-options">
              {WINDOWS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filters.reminderWindow === key}
                  onClick={() => onFiltersChange({ reminderWindow: key })}
                  className={`sg-filter ${filters.reminderWindow === key ? 'active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}

        <label className="sg-check">
          <input
            type="checkbox"
            checked={filters.onlyUnsent}
            onChange={(e) => onFiltersChange({ onlyUnsent: e.target.checked })}
          />
          Ocultar las que ya recibieron mensaje
        </label>
      </div>
    </>
  );
}
