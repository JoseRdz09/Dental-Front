
import { api } from "../../../../../lib/axios";

import type {
  Patient,
  Prescription,
  PrescriptionContext,
  PrescriptionDraft,
} from "../types/prescriptionsTypes";

export const prescriptionsService = {
  async getPatients(): Promise<Patient[]> {
    const { data } = await api.get("/api/patients/directory");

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
        weight: prescription.weight || null,
        items: prescription.items.map(
          ({ key, ...item }) => item
        ),
      }
    );

    return data.prescription;
  },
};
