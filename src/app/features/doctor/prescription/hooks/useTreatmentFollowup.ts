import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../auth/hooks/useAuth";
import { treatmentFollowupService } from "../services/treatmentFollowupService";
import type { NextTreatmentDraft, TreatmentFollowup } from "../types/treatmentFollowupTypes";

export function useTreatmentFollowup(patientId: number) {
  const { activeClinic, user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const key = ["treatment-followup", activeClinic?.id, user?.id, patientId] as const;

  const followup = useQuery({
    queryKey: [...key, page],
    queryFn: ({ signal }) => treatmentFollowupService.get(patientId, page, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });

  const savePlan = useMutation({
    mutationFn: (plan: NextTreatmentDraft) => treatmentFollowupService.update(patientId, plan),
    onSuccess: (next_treatment) => {
      queryClient.setQueriesData<TreatmentFollowup>({ queryKey: key }, (current) =>
        current && { ...current, next_treatment },
      );
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });

  return { followup, savePlan, page, setPage };
}
