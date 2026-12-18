import type { AppointmentStatus } from "../types/appointment";
import type {
  ApiAppointmentOptions,
  ApiAppointmentStats,
  ApiPatient,
  AppointmentDetail,
} from "../services/appointmentService";

export const NO_CLINIC_MESSAGE = "No hay una clínica seleccionada.";
export const MIN_SEARCH_LENGTH = 2;

export const STALE_TIME_DEFAULT = 30 * 1000;
export const STALE_TIME_OPTIONS = 5 * 60 * 1000;

export const EMPTY_APPOINTMENTS: AppointmentDetail[] = [];
export const EMPTY_PATIENTS: ApiPatient[] = [];

export const EMPTY_OPTIONS: ApiAppointmentOptions = {
  dentists: [],
  treatments: [],
};

export const EMPTY_STATS: ApiAppointmentStats = {
  today: 0,
  pending: 0,
  upcoming: 0,
  cancelled: 0,
};

/** Debe coincidir con AppointmentStatus::isClosed() del backend. */
export const CLOSED_STATUSES: ReadonlySet<AppointmentStatus> =
  new Set<AppointmentStatus>(["Completada", "Cancelada"]);