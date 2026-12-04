import { useCallback, useMemo, useState } from 'react';
import { DEFAULT_FILTERS } from '../constants/NotificationsConstants';
import type { Filters, TabKey } from '../types/NotificationsTypes';
import { buildListParams } from '../utils/NotificationsUtils';
import { useNotificationList } from './useNotificationList';
import { useNotificationSummary } from './useNotificationSummary';

/** Orquesta pestaña, filtros, paginación y recarga. La vista solo pinta. */
export function useNotificationsController() {
  const [tab, setTab] = useState<TabKey>('confirmations');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const summary = useNotificationSummary(refreshKey);
  const params = useMemo(() => buildListParams(tab, filters), [tab, filters]);
  const list = useNotificationList(tab, params, page, refreshKey);

  const changeTab = useCallback((next: TabKey) => {
    setTab(next);
    setPage(1);
  }, []);

  // Cualquier cambio de filtro regresa a la primera página.
  const updateFilters = useCallback((patch: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  }, []);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  return { tab, filters, summary, changeTab, updateFilters, setPage, refresh, ...list };
}
