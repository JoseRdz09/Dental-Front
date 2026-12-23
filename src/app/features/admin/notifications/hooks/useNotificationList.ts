
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../auth/hooks/useAuth';

import { notificationsService } from '../services/NotificationsService';
import type {
  NotificationRow,
  TabKey,
} from '../types/NotificationsTypes';

import { getErrorMessage } from '../utils/NotificationsUtils';
import { notificationKeys } from './notificationKeys';

const LIST_STALE_TIME = 1000 * 30;

export function useNotificationList(
  tab: TabKey,
  params: Record<string, unknown>,
  page: number,
) {
  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id ?? null;

  const query = useQuery({
    queryKey: notificationKeys.list(
      clinicId,
      tab,
      params,
      page,
    ),

    queryFn: ({ signal }) =>
      notificationsService.list(
        tab,
        { ...params, clinic_id: clinicId },
        page,
        signal,
      ),

    enabled: !authLoading && clinicId !== null,

    staleTime: LIST_STALE_TIME,

    // Conserva datos anteriores solamente dentro de la misma clínica.
    placeholderData: (previousData, previousQuery) => {
      const previousClinicId = previousQuery?.queryKey[2];

      return previousClinicId === clinicId
        ? previousData
        : undefined;
    },
  });

  const rows: NotificationRow[] = query.data?.data ?? [];

  return {
    rows,
    meta: query.data?.meta ?? null,

    loading: authLoading || query.isLoading,
    fetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,

    error: query.isError
      ? getErrorMessage(query.error, 'No se pudo cargar la lista.')
      : null,

    retry: query.refetch,
  };
}
