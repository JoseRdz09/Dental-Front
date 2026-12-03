
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { followupService } from '../services/FollowupService';
import { followupKeys } from '../queries/followupKeys';
import { PAGE_SIZE } from '../constants/FollowupConstants';
import { getErrorMessage } from '../utils/FollowupUtils';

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

  const params: PendingParams = {
    page,
    limit: PAGE_SIZE,
    ...(contactPeriod ? { contact_period: contactPeriod } : {}),
    ...(followupStatus ? { followup_status: followupStatus } : {}),
  };

  const pendingQuery = useQuery({
    queryKey: followupKeys.list(params),
    queryFn: async () => {
      return await followupService.getPending(params);
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const total = pendingQuery.data?.total ?? 0;

  return {
    items: pendingQuery.data?.items ?? [],
    total,

    loading: pendingQuery.isPending,
    fetching: pendingQuery.isFetching,

    error: pendingQuery.error
      ? getErrorMessage(pendingQuery.error)
      : '',

    page,
    setPage,

    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),

    reload: pendingQuery.refetch,
  };
}
