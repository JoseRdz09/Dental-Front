
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import LoadingScreenMin from "../../../../../assets/shared/components/LoadingScreenMin";

import "../css/Table.css";

export type Col<T> = [
  title: string,
  render: (row: T) => ReactNode
];

type Props<T> = {
  cols: Col<T>[];
  rows?: T[] | null;
  tone?: (row: T) => string;
};

export function Table<T extends { id?: number }>({
  cols,
  rows,
  tone,
}: Props<T>) {
  const [s, setS] = useState("");
  const [page, setPage] = useState(1);
  const contentRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ compact: false, pageSize: 1 });
  const hasRows = rows != null;

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const compact = width < Math.max(680, cols.length * 135);
      const styles = getComputedStyle(content);
      const size = (property: string, fallback: number) => Number.parseFloat(styles.getPropertyValue(property)) || fallback;
      const rowHeight = size("--inventory-row-height", 54);
      const headerHeight = size("--inventory-table-header-height", 42);
      const pageSize = compact
        ? 5
        : Math.max(1, Math.floor((height - headerHeight - 2) / rowHeight));
      setLayout((previous) => previous.compact === compact && previous.pageSize === pageSize
        ? previous
        : { compact, pageSize });
    });

    observer.observe(content);
    return () => observer.disconnect();
  }, [hasRows, cols.length]);

  if (!rows) {
    return <LoadingScreenMin variant="section" />;
  }

  const shown = rows.filter((r) =>
    JSON.stringify(r)
      .toLowerCase()
      .includes(s.toLowerCase())
  );
  const pageCount = Math.max(1, Math.ceil(shown.length / layout.pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * layout.pageSize;
  const visibleRows = shown.slice(start, start + layout.pageSize);

  function changePage(nextPage: number) {
    setPage(nextPage);
    const content = contentRef.current;
    if (!content) return;
    content.scrollTop = 0;
    if (content.getBoundingClientRect().top < 0) {
      content.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div className="catalog-table" data-compact={layout.compact}>

      {/* Buscador y contador */}
      <div className="catalog-table__toolbar">

        <div className="catalog-table__search">
          <svg
            className="catalog-table__search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>

          <input
            type="search"
            placeholder="Buscar registros..."
            aria-label="Buscar registros"
            value={s}
            onChange={(e) => { setS(e.target.value); setPage(1); }}
          />
        </div>

        <span className="catalog-table__count">
          Mostrando{" "}
          <strong>{shown.length}</strong>{" "}
          de{" "}
          <strong>{rows.length}</strong>{" "}
          registros
        </span>

      </div>

      {/* Tabla */}
      <div className="catalog-table__scroll" ref={contentRef}>
        <table className="catalog-table__table">

          <thead>
            <tr>
              {cols.map(([h]) => (
                <th key={h} scope="col">{h}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visibleRows.map((r, i) => (
              <tr
                key={r.id ?? i}
                className={tone?.(r)}
              >
                {cols.map(([h, fn]) => {
                  const value = fn(r);
                  return (
                    <td key={h} data-label={h}>
                      <div className={`catalog-table__value ${h === "Acciones" ? "catalog-table__value--actions" : ""}`} title={typeof value === "string" || typeof value === "number" ? String(value) : undefined}>{value}</div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>

        </table>

        {/* Sin resultados */}
        {!shown.length && (
          <div className="catalog-table__empty">

            <div className="catalog-table__empty-icon">
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </div>

            <p className="catalog-table__empty-title">
              {s
                ? "No se encontraron resultados"
                : "No hay registros todavía"}
            </p>

            <p className="catalog-table__empty-description">
              {s
                ? "Intenta con otro término de búsqueda."
                : "Los registros que agregues aparecerán aquí."}
            </p>

          </div>
        )}

      </div>

      {shown.length > 0 && (
        <nav className="catalog-table__pagination" aria-label="Páginas del listado">
          <span aria-live="polite">{start + 1}–{Math.min(start + layout.pageSize, shown.length)} de {shown.length}</span>
          <div>
            <button type="button" disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}>Anterior</button>
            <span aria-live="polite">{currentPage} / {pageCount}</span>
            <button type="button" disabled={currentPage === pageCount} onClick={() => changePage(currentPage + 1)}>Siguiente</button>
          </div>
        </nav>
      )}

    </div>
  );
}
