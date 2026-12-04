import { useQuery } from '@tanstack/react-query';

import { notificationsService } from '../services/NotificationsService';
import { notificationKeys } from './notificationKeys';

const SUMMARY_STALE_TIME = 1000 * 60; // 1 minuto

export function useNotificationSummary() {
  const query = useQuery({
    queryKey: notificationKeys.summaries(),

    queryFn: ({ signal }) =>
      notificationsService.summary(signal),

    staleTime: SUMMARY_STALE_TIME,
  });

  return {
    summary: query.data ?? null,

    loading: query.isPending,

    fetching: query.isFetching,

    error: query.isError,

    retry: query.refetch,
  };
}