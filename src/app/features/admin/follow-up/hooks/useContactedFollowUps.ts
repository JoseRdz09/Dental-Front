
import { useQuery } from '@tanstack/react-query';

import { followupService } from '../services/FollowupService';
import { followupKeys } from '../queries/followupKeys';

import type { ContactedParams } from '../types/FollowupTypes';

export function useContactedFollowUps(params: ContactedParams) {
  return useQuery({
    queryKey: followupKeys.contactedList({
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      ...(params.search ? { search: params.search } : {}),
    }),

    queryFn: () => followupService.getContacted(params),

    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
}
