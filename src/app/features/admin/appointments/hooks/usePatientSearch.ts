import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../auth/hooks/useAuth";
import { searchPatients } from "../services/appointmentService";
import {
  EMPTY_PATIENTS,
  MIN_SEARCH_LENGTH,
  NO_CLINIC_MESSAGE,
  STALE_TIME_DEFAULT,
} from "../constants/AppointmentConstants";
import { appointmentKeys } from "../queryKeys/appointmentKeys";
import { required } from "../utils/appointmentUtils";
import { useDebouncedValue } from "./useDebouncedValue";

export function usePatientSearch(search: string, debounceMs = 300) {
  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id ?? null;

  const trimmed = search.trim();
  const debouncedSearch = useDebouncedValue(trimmed, debounceMs);

  const canSearch =
    !authLoading &&
    clinicId !== null &&
    debouncedSearch.length >= MIN_SEARCH_LENGTH;

  const patientsQuery = useQuery({
    queryKey: appointmentKeys.patientSearch(clinicId, debouncedSearch),
    queryFn: ({ signal }) =>
      searchPatients(required(clinicId, NO_CLINIC_MESSAGE), debouncedSearch, {
        signal,
      }),
    enabled: canSearch,
    staleTime: STALE_TIME_DEFAULT,
    placeholderData: undefined, // No mostrar pacientes de otra clínica.
  });

  const isDebouncing =
    trimmed.length >= MIN_SEARCH_LENGTH && trimmed !== debouncedSearch;

  return {
    patients: canSearch ? (patientsQuery.data ?? EMPTY_PATIENTS) : EMPTY_PATIENTS,
    loading:
      authLoading || isDebouncing || (canSearch && patientsQuery.isFetching),
    error: patientsQuery.error,
  };
}