import { api } from "../../../../../lib/axios";
import type { Odontogram, PatientOdontogram } from "../types/dentalChartType";

export async function getOdontogram(patientId: number): Promise<PatientOdontogram> {
  const { data } = await api.get<PatientOdontogram>(`/api/patients/${patientId}/odontogram`);
  return data;
}

export async function saveOdontogram(patientId: number, chart: Odontogram): Promise<Odontogram> {
  await api.get("/sanctum/csrf-cookie");
  const { data } = await api.put<Odontogram>(`/api/patients/${patientId}/odontogram`, chart);
  return data;
}
