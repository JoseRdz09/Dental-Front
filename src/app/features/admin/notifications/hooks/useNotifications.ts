
import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../../auth/hooks/useAuth';

import { DEFAULT_FILTERS } from '../constants/NotificationsConstants';
import type { Filters, TabKey } from '../types/NotificationsTypes';
import { buildListParams } from '../utils/NotificationsUtils';
import { useNotificationList } from './useNotificationList';
import { useNotificationSummary } from './useNotificationSummary';
import { notificationKeys } from './notificationKeys';

/** Orquesta pestaña, filtros, clínica, paginación y recarga. */
export function useNotificationsController() {
  const queryClient = useQueryClient();

  const { activeClinic } = useAuth();

  const clinicId = activeClinic?.id ?? null;

  const [tab, setTab] = useState<TabKey>('pending');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);

  // Los hooks obtienen la clínica directamente desde useAuth.
  const summaryQuery = useNotificationSummary();
  const summary = summaryQuery.summary;

  const params = useMemo(
    () => buildListParams(tab, filters),
    [tab, filters]
  );

  const list = useNotificationList(tab, params, page);

  const changeTab = useCallback((next: TabKey) => {
    setTab(next);
    setPage(1);
  }, []);

  const updateFilters = useCallback((patch: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: notificationKeys.lists(),
      }),
      queryClient.invalidateQueries({
        queryKey: notificationKeys.summaries(),
      }),
    ]);
  }, [queryClient]);

  return {
    tab,
    filters,
    summary,
    clinicId,
    changeTab,
    updateFilters,
    setPage,
    refresh,
    ...list,
  };
}
