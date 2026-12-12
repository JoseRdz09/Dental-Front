import { api } from "../../../../../lib/axios";
import type { PatientRecordData } from "../types/recordTypes";

export const patientRecordApi = {
  getRecord: async (
    patientId: number,
    signal?: AbortSignal
  ): Promise<PatientRecordData> => {
    const { data } = await api.get(
      `/api/patients/${patientId}/record`,
      { signal }
    );

    return data;
  },
};