
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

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
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => {
    setVersion(v => v + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !endpoint) {
      setLoading(false);
      return;
    }

    let active = true;

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await api<T>(endpoint);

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
  }, [endpoint, enabled, version]);

  return {
    data,
    loading,
    error,
    reload,
  };
}
