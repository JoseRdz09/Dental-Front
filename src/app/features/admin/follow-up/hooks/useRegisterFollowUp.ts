
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { followupService } from '../services/FollowupService';
import { followupKeys } from '../queries/followupKeys';
import { getErrorMessage } from '../utils/FollowupUtils';

import type { CreateFollowupPayload } from '../types/FollowupTypes';

export function useRegisterFollowUp(onSuccess?: () => void) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload: CreateFollowupPayload) =>
      followupService.create(payload),

    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: followupKeys.history(variables.patient_id),
        }),

        queryClient.invalidateQueries({
          queryKey: followupKeys.lists(),
        }),

        queryClient.invalidateQueries({
          queryKey: followupKeys.contacted(),
        }),
      ]);

      onSuccess?.();
    },
  });

  return {
    submit: mutation.mutate,
    submitAsync: mutation.mutateAsync,
    saving: mutation.isPending,
    error: mutation.error
      ? getErrorMessage(mutation.error)
      : '',
    reset: mutation.reset,
  };
}
