
import { useQuery } from '@tanstack/react-query';

import { followupService } from '../services/FollowupService';
import { followupKeys } from '../queries/followupKeys';

export function useFollowUpHistory(patientId: number) {
  return useQuery({
    queryKey: followupKeys.history(patientId),

    queryFn: () => followupService.getHistory(patientId),

    enabled: Number.isInteger(patientId) && patientId > 0,

    staleTime: 2 * 60 * 1000,

    gcTime: 10 * 60 * 1000,
  });
}
