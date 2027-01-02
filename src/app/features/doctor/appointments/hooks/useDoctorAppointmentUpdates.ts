import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getReverb } from "../../../../../lib/realtime/reverb";
import { watchDoctorAppointments, type AppointmentsLiveStatus } from "./doctorAppointmentStream";

export function useDoctorAppointmentUpdates(doctorId?: number, clinicId?: number): AppointmentsLiveStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AppointmentsLiveStatus>("connecting");

  useEffect(() => {
    if (!doctorId || !clinicId) {
      setStatus("unavailable");
      return;
    }

    return watchDoctorAppointments(queryClient, doctorId, clinicId, getReverb(), setStatus);
  }, [clinicId, doctorId, queryClient]);

  return status;
}
