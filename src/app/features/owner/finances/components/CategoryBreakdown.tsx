import type { CategoryTotal } from "../types/financeTypes";
import { useFinancePagination } from "../hooks/useFinancePagination";
import { money } from "../utils/financeUtils";

export default function CategoryBreakdown({ categories }: { categories: CategoryTotal[] }) {
  const p = useFinancePagination(categories.length, 4);

  return (
    <section className="fin-panel fin-breakdown">
      <h2 className="fin-panel__title">Gastos por categoría</h2>
      <div className="fin-breakdown__list">
        {categories.length === 0 ? (
          <p className="fin-empty">Aún no hay gastos pagados este mes.</p>
        ) : (
          <ul className="fin-cats">
            {categories.slice(p.start, p.start + p.pageSize).map((c) => (
              <li key={c.id}>
                <div className="fin-cats__head">
                  <span className="fin-cats__name" title={c.name}><i className="fin-dot" style={{ background: c.color }} />{c.name}</span>
                  <span className="fin-cats__amount">{money(c.total)} <small>{c.percent}%</small></span>
                </div>
                <div className="fin-cats__track"><div className="fin-cats__fill" style={{ width: `${c.percent}%`, background: c.color }} /></div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {p.pageCount > 1 && (
        <nav className="fin-pagination fin-pagination--small" aria-label="Páginas de categorías">
          <button type="button" disabled={p.currentPage === 1} onClick={() => p.setPage(p.currentPage - 1)}>Anterior</button>
          <span aria-live="polite">{p.currentPage} / {p.pageCount}</span>
          <button type="button" disabled={p.currentPage === p.pageCount} onClick={() => p.setPage(p.currentPage + 1)}>Siguiente</button>
        </nav>
      )}
    </section>
  );
}
