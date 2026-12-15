import { useState } from "react";
import { MIN_SEARCH_LENGTH, usePatientSearch } from "../hooks/useAppointments";

export function usePatientPicker(
  clinicId: number,
  initialName: string,
  disabled: boolean,
) {
  const [search, setSearch] = useState(initialName);
  const [open, setOpen] = useState(false);

  const term = !disabled && open ? search.trim() : "";

  // El debounce ya lo hace usePatientSearch.
  const { patients, loading, error } = usePatientSearch(clinicId, term);

  return {
    search,
    setSearch,
    setOpen,
    showResults: term.length >= MIN_SEARCH_LENGTH,
    patients,
    loading,
    error,
  };
}