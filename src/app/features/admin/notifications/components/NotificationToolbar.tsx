import type { Filters, ReminderWindow, Summary, TabKey } from '../types/NotificationsTypes';

/* ------------------------------------------------------------------ Tabs */

const TABS: { key: TabKey; label: string; badge: (s: Summary) => number }[] = [
  { key: 'confirmations', label: 'Confirmación de citas', badge: (s) => s.confirmations },
  { key: 'reminders', label: 'Recordatorios', badge: () => 0 },
  { key: 'unconfirmed', label: 'Citas no confirmadas', badge: (s) => s.unconfirmed },
];

function Tabs({
  active,
  summary,
  onChange,
}: {
  active: TabKey;
  summary: Summary | null;
  onChange: (tab: TabKey) => void;
}) {
  return (
    <div role="tablist" aria-label="Secciones de notificaciones" className="sg-tabs">
      {TABS.map((t) => {
        const badge = summary ? t.badge(summary) : 0;
        return (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={active === t.key}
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

/* --------------------------------------------------------------- Filtros */

type FiltersProps = {
  filters: Filters;
  summary: Summary | null;
  onChange: (patch: Partial<Filters>) => void;
};

function ReminderFilters({ filters, summary, onChange }: FiltersProps) {
  const options: { key: ReminderWindow; label: string; count?: number }[] = [
    { key: 'tomorrow', label: 'Citas de mañana', count: summary?.reminders_tomorrow },
    { key: 'upcoming', label: 'Próximas horas', count: summary?.reminders_upcoming },
  ];

  return (
    <div className="sg-contact-filters">
      <span className="sg-filter-label">Periodo</span>
      <div className="sg-filter-options">
        {options.map(({ key, label, count }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filters.reminderWindow === key}
            onClick={() => onChange({ reminderWindow: key })}
            className={`sg-filter ${filters.reminderWindow === key ? 'active' : ''}`}
          >
            {label}
            {count ? ` (${count})` : ''}
          </button>
        ))}
      </div>

      <label className="sg-check">
        <input
          type="checkbox"
          checked={filters.onlyUnsent}
          onChange={(e) => onChange({ onlyUnsent: e.target.checked })}
        />
        Ocultar los que ya recibieron recordatorio
      </label>
    </div>
  );
}

function UnconfirmedFilters({ filters, onChange }: FiltersProps) {
  return (
    <div className="sg-contact-filters">
      <label className="sg-filter-label" htmlFor="sg-within-hours">
        Mostrar citas que empiezan en
      </label>
      <select
        id="sg-within-hours"
        className="sg-select"
        value={filters.withinHours}
        onChange={(e) => onChange({ withinHours: e.target.value })}
      >
        <option value="">Cualquier momento</option>
        <option value="24">Las próximas 24 h</option>
        <option value="48">Las próximas 48 h</option>
        <option value="72">Los próximos 3 días</option>
      </select>
    </div>
  );
}

/* --------------------------------------------------------------- Toolbar */

type Props = {
  tab: TabKey;
  filters: Filters;
  summary: Summary | null;
  onTabChange: (tab: TabKey) => void;
  onFiltersChange: (patch: Partial<Filters>) => void;
};

export function NotificationToolbar({ tab, filters, summary, onTabChange, onFiltersChange }: Props) {
  return (
    <>
      <Tabs active={tab} summary={summary} onChange={onTabChange} />
      {tab === 'reminders' && (
        <ReminderFilters filters={filters} summary={summary} onChange={onFiltersChange} />
      )}
      {tab === 'unconfirmed' && (
        <UnconfirmedFilters filters={filters} summary={summary} onChange={onFiltersChange} />
      )}
    </>
  );
}
