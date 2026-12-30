import toast from "react-hot-toast";
import type { useFinanceCategories } from "../hooks/useFinanceQueries";
import { errorMessage } from "../utils/financeUtils";

export default function CategoryLoadStatus({ query }: { query: ReturnType<typeof useFinanceCategories> }) {
  if (query.isPending) return <p role="status">Cargando categorías…</p>;
  if (!query.isError) return null;

  async function retry() {
    const toastId = toast.loading("Consultando categorías…");
    const result = await query.refetch({ cancelRefetch: false });
    if (result.isError) {
      toast.error(errorMessage(result.error, "No se pudieron cargar las categorías."), { id: toastId });
      return;
    }
    toast.success("Categorías cargadas.", { id: toastId });
  }

  return (
    <div className="fin-alert" role="alert">
      <p>No se pudieron cargar las categorías.</p>
      <button
        type="button"
        className="fin-btn fin-btn--ghost"
        disabled={query.isFetching}
        onClick={() => void retry()}
      >
        Reintentar
      </button>
    </div>
  );
}
