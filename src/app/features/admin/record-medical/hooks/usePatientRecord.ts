
import { useEffect, useState } from "react";
import { patientRecordApi } from "../services/patientRecordApi";
import type {
  AppointmentStatus,
  PatientRecordData,
} from "../types/recordTypes";

const STATUS_MAP: Record<string, AppointmentStatus> = {
  Pendiente: "pending",
  Confirmada: "confirmed",
  Completada: "completed",
  Cancelada: "cancelled",

  pending: "pending",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
};

function normalizeRecord(data: PatientRecordData): PatientRecordData {
  return {
    ...data,
    appointments: data.appointments.map((appointment) => {
      const backendStatus = String(appointment.status);

      return {
        ...appointment,
        status: STATUS_MAP[backendStatus] ?? appointment.status,
      };
    }),
  };
}

export default function usePatientRecord(patientId: number) {
  const [data, setData] = useState<PatientRecordData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    setData(null);
    setError("");

    patientRecordApi
      .getRecord(patientId, controller.signal)
      .then((response) => {
        setData(normalizeRecord(response));
      })
      .catch((e: any) => {
        if (!controller.signal.aborted) {
          setError(
            e.response?.data?.message ||
              "No se pudo cargar el expediente. Cierra e inténtalo de nuevo."
          );
        }
      });

    return () => controller.abort();
  }, [patientId]);

  const print = () => {
    if (!data) return;

    const previous = document.title;

    document.title = `Expediente ${data.patient.record_clinical}`;

    window.addEventListener(
      "afterprint",
      () => (document.title = previous),
      { once: true }
    );

    window.print();
  };

  return {
    data,
    error,
    print,
  };
}
