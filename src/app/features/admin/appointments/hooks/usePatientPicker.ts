import { useState } from "react";

import { MIN_SEARCH_LENGTH } from "../constants/AppointmentConstants";
import { usePatientSearch } from "./usePatientSearch";

export function usePatientPicker(initialName: string, disabled: boolean) {
  const [search, setSearch] = useState(initialName);
  const [open, setOpen] = useState(false);

  const term = !disabled && open ? search.trim() : "";

  // La clínica activa se obtiene desde useAuth().
  const { patients, loading, error } = usePatientSearch(term);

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