import { useAuth } from "../../../../auth/hooks/useAuth";

export function useActiveClinic() {
  const {
    clinics,
    activeClinic,
    setActiveClinic,
    loading,
  } = useAuth();

  return {
    clinics,
    activeClinic,
    clinicId: activeClinic?.id ?? null,

    selectClinic: setActiveClinic,

    loading,
    error: null,
  };
}