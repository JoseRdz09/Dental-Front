import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { followupService } from '../services/FollowupService';
import { followupKeys } from '../queries/followupKeys';
import { PAGE_SIZE } from '../constants/FollowupConstants';
import { getErrorMessage } from '../utils/FollowupUtils';
import { useAuth } from '../../../auth/hooks/useAuth';

import type {
  ContactPeriod,
  FollowupStatus,
  PendingParams,
} from '../types/FollowupTypes';

export function useFollowUps(
  contactPeriod?: ContactPeriod,
  followupStatus?: FollowupStatus,
) {
  const [page, setPage] = useState(1);

  const { activeClinic, loading: authLoading } = useAuth();
  const clinicId = activeClinic?.id;

  // Al cambiar de clínica se vuelve a la primera página.
  useEffect(() => {
    setPage(1);
  }, [clinicId]);

  const params: PendingParams = {
    ...(clinicId ? { clinic_id: clinicId } : {}),
    page,
    limit: PAGE_SIZE,
    ...(contactPeriod ? { contact_period: contactPeriod } : {}),
    ...(followupStatus ? { followup_status: followupStatus } : {}),
  };

  const pendingQuery = useQuery({
    // params incluye clinic_id, así cada clínica tiene su propia caché.
    queryKey: followupKeys.list(params),
    queryFn: async () => {
      return await followupService.getPending(params);
    },
    // No pedir nada hasta tener una clínica activa.
    enabled: Boolean(clinicId),
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const total = pendingQuery.data?.total ?? 0;

  return {
    items: pendingQuery.data?.items ?? [],
    total,

    loading: authLoading || pendingQuery.isLoading,
    fetching: pendingQuery.isFetching,
    isPlaceholderData: pendingQuery.isPlaceholderData,

    error: pendingQuery.error
      ? getErrorMessage(pendingQuery.error)
      : '',

    page,
    setPage,

    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),

    reload: pendingQuery.refetch,
  };
}
