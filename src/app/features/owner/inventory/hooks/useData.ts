import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "../../../auth/hooks/useAuth";

interface UseDataResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useData<T>(
  endpoint: string,
  enabled: boolean = true
): UseDataResult<T> {
  const { activeClinic, loading: authLoading } = useAuth();

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const clinicId = activeClinic?.id;

  const reload = useCallback(() => {
    setVersion(v => v + 1);
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!enabled || !endpoint || !clinicId) {
      setData(null);
      setLoading(false);
      return;
    }

    let active = true;

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const separator = endpoint.includes("?") ? "&" : "?";
        const url = `${endpoint}${separator}clinic_id=${clinicId}`;

        const result = await api<T>(url);

        if (active) {
          setData(result);
        }
      } catch (err: unknown) {
        if (active) {
          const message =
            err instanceof Error
              ? err.message
              : "Error al obtener los datos.";

          setError(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, [endpoint, enabled, clinicId, authLoading, version]);

  return {
    data,
    loading: loading || authLoading,
    error,
    reload,
  };
}