import { useNotificationsController } from '../hooks/useNotifications';
import LoadingScreen from '../../../../../assets/shared/components/LoadingScreen';
import LoadingScreenMin from '../../../../../assets/shared/components/LoadingScreenMin';
import { NotificationList } from './NotificationList';
import { NotificationError } from './NotificationStates';
import { NotificationToolbar } from './NotificationToolbar';
import { Pagination } from './Pagination';

import '../../follow-up/css/PendingFollowUps.css';
import '../../follow-up/css/PatientRow.css';
import '../css/Notifications.css';

export function NotificationsView() {
  const {
    tab,
    filters,
    summary,
    rows,
    meta,
    loading,
    isPlaceholderData,
    error,
    changeTab,
    updateFilters,
    setPage,
    refresh,
  } = useNotificationsController();

  return (
    <section className="sg-pending nt-notifications">
      <div className="sg-list-header">
        <div>
          <h2>
            <span className="sg-title-primary">Notificaciones</span>{' '}
            <span className="sg-title-accent">WhatsApp</span>
          </h2>
          <span>Contacta a tus pacientes para confirmar y recordar sus citas.</span>
        </div>

        <div className="sg-total">
          <span className="sg-total-number">{meta?.total ?? 0}</span>
          <span className="sg-total-label">Citas</span>
        </div>
      </div>

      <NotificationToolbar
        tab={tab}
        filters={filters}
        summary={summary}
        onTabChange={changeTab}
        onFiltersChange={updateFilters}
      />

      {error ? (
        <NotificationError message={error} onRetry={refresh} />
      ) : loading && rows.length === 0 ? (
        <LoadingScreen variant="section" />
      ) : isPlaceholderData ? (
        <LoadingScreenMin variant="section" />
      ) : (
        <>
          <NotificationList
            tab={tab}
            rows={rows}
            meta={meta}
            refreshing={loading}
            onSent={refresh}
          />
          <Pagination meta={meta} onChange={setPage} />
        </>
      )}
    </section>
  );
}
