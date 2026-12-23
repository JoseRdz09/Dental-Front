import { TAB_CONFIG } from '../constants/NotificationsConstants';
import type { TabKey } from '../types/NotificationsTypes';

export function NotificationError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="sg-error" role="alert">
      <div className="sg-error-content">
        <span className="sg-error-icon" aria-hidden="true">!</span>
        <div>
          <strong>No se pudo cargar la lista</strong>
          <p>{message}</p>
        </div>
      </div>
      <button type="button" className="sg-retry" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}

export function NotificationEmpty({ tab }: { tab: TabKey }) {
  const { emptyTitle, empty } = TAB_CONFIG[tab];
  return (
    <div className="sg-empty">
      <div className="sg-empty-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      </div>
      <h3>{emptyTitle}</h3>
      <p>{empty}</p>
    </div>
  );
}
