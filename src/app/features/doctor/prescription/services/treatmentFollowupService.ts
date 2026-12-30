import { api } from "../../../../../lib/axios";
import type {
  NextTreatment,
  NextTreatmentDraft,
  TreatmentFollowup,
} from "../types/treatmentFollowupTypes";

export const treatmentFollowupService = {
  async get(patientId: number, page: number, signal: AbortSignal) {
    const { data } = await api.get<TreatmentFollowup>(
      `/api/patients/${patientId}/treatment-followup`,
      { params: { page }, signal },
    );
    return data;
  },

  async update(patientId: number, plan: NextTreatmentDraft) {
    const { data } = await api.put<{ next_treatment: NextTreatment }>(
      `/api/patients/${patientId}/treatment-followup`,
      plan,
    );
    return data.next_treatment;
  },
};
