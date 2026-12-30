import type {
  ApiAppointmentOptions,
  ApiAppointmentStats,
  ApiPatient,
  CalendarAppointment,
} from "../services/appointmentService";

export const NO_CLINIC_MESSAGE = "No hay una clínica seleccionada.";
export const MIN_SEARCH_LENGTH = 2;

export const STALE_TIME_DEFAULT = 30 * 1000;
export const STALE_TIME_OPTIONS = 5 * 60 * 1000;

export const EMPTY_APPOINTMENTS: CalendarAppointment[] = [];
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
