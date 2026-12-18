
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../auth/hooks/useAuth';

import { notificationsService } from '../services/NotificationsService';
import { notificationKeys } from './notificationKeys';

const SUMMARY_STALE_TIME = 1000 * 60;

export function useNotificationSummary() {
  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id ?? null;

  const query = useQuery({
    queryKey: notificationKeys.summary(clinicId),

    queryFn: ({ signal }) =>
      notificationsService.summary(clinicId!, signal),

    enabled: !authLoading && clinicId !== null,

    staleTime: SUMMARY_STALE_TIME,
  });

  return {
    summary: query.data ?? null,

    loading: authLoading || query.isPending,

    fetching: query.isFetching,

    error: query.isError,

    retry: query.refetch,
  };
}
