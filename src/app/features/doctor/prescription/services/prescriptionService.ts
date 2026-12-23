
import { api } from "../../../../../lib/axios";

import type {
  Patient,
  Prescription,
  PrescriptionContext,
  PrescriptionDraft,
} from "../types/prescriptionsTypes";

export const prescriptionsService = {
  async getPatients(clinicId: number): Promise<Patient[]> {
    const { data } = await api.get("/api/patients/directory", {
      params: { clinic_id: clinicId },
    });

    return (data.data as Patient[]).filter(
      (patient) => patient.status === "active"
    );
  },

  async getPatientContext(
    patientId: string
  ): Promise<PrescriptionContext> {
    const [patientResponse, historyResponse] =
      await Promise.all([
        api.get(`/api/patients/${patientId}`),
        api.get(`/api/patients/${patientId}/prescriptions`),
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
