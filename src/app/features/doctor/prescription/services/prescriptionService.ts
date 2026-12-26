
import { api } from "../../../../../lib/axios";

import type {
  Prescription,
  PrescriptionContext,
  PrescriptionDraft,
} from "../types/prescriptionsTypes";

export const prescriptionsService = {
  async getPatientContext(
    patientId: string,
    signal?: AbortSignal,
  ): Promise<PrescriptionContext> {
    const [patientResponse, historyResponse] =
      await Promise.all([
        api.get(`/api/patients/${patientId}`, { signal }),
        api.get(`/api/patients/${patientId}/prescriptions`, { signal }),
      ]);

    return {
      patient: patientResponse.data.patient,
      clinic: historyResponse.data.clinic_name,
      dentists: historyResponse.data.doctors ?? [],
      history: historyResponse.data.data ?? [],
    };
  },

  async create(
    patientId: number,
    doctorId: number,
    prescription: PrescriptionDraft
  ): Promise<Prescription> {
    const { data } = await api.post(
      `/api/patients/${patientId}/prescriptions`,
      {
        doctor_id: doctorId,
        ...prescription,
      }
    );

    return data.prescription;
  },

};
