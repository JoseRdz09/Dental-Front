import { useQuery, keepPreviousData } from '@tanstack/react-query';

import { notificationsService } from '../services/NotificationsService';
import type {
  NotificationRow,
  TabKey,
} from '../types/NotificationsTypes';

import { getErrorMessage } from '../utils/NotificationsUtils';
import { notificationKeys } from './notificationKeys';

const LIST_STALE_TIME = 1000 * 30; // 30 segundos

export function useNotificationList(
  tab: TabKey,
  params: Record<string, unknown>,
  page: number,
) {
  const query = useQuery({
    queryKey: notificationKeys.list(tab, params, page),

    queryFn: ({ signal }) =>
      notificationsService.list(tab, params, page, signal),

    staleTime: LIST_STALE_TIME,

    placeholderData: keepPreviousData,
  });

  const rows: NotificationRow[] = query.data?.data ?? [];

  return {
    rows,
    meta: query.data?.meta ?? null,

    loading: query.isPending,
    fetching: query.isFetching,

    error: query.isError
      ? getErrorMessage(query.error, 'No se pudo cargar la lista.')
      : null,

    retry: query.refetch,
  };
}