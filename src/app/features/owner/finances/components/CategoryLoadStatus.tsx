import type { useFinanceCategories } from "../hooks/useFinanceQueries";

export default function CategoryLoadStatus({ query }: { query: ReturnType<typeof useFinanceCategories> }) {
  if (query.isPending) return <p role="status">Cargando categorías…</p>;
  if (!query.isError) return null;

  return (
    <div className="fin-alert" role="alert">
      <p>No se pudieron cargar las categorías.</p>
      <button
        type="button"
        className="fin-btn fin-btn--ghost"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Reintentar
      </button>
    </div>
  );
}
