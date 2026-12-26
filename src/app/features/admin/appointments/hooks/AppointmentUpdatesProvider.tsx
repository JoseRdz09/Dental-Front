import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useAppointmentUpdates } from "./useAppointmentUpdates";

type AppointmentStream = {
  clinicId: number | null;
  status: ReturnType<typeof useAppointmentUpdates>;
};

const AppointmentLiveContext = createContext<AppointmentStream | null>(null);

export function useAppointmentLiveStatus(clinicId: number | null) {
  const stream = useContext(AppointmentLiveContext);
  return stream?.clinicId === clinicId ? stream.status : "unavailable";
}

/** Keep cached calendars synchronized while navigating the administrative panel. */
export default function AppointmentUpdatesProvider({ clinicId, children }: {
  clinicId: number | null;
  children: ReactNode;
}) {
  const status = useAppointmentUpdates(clinicId);
  const stream = useMemo(() => ({ clinicId, status }), [clinicId, status]);

  return <AppointmentLiveContext value={stream}>{children}</AppointmentLiveContext>;
}
