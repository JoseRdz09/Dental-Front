
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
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

  useEffect(() => {
    setS("");
  }, [rows]);

  if (!rows) {
    return <LoadingScreenMin variant="section" />;
  }

  const shown = rows.filter((r) =>
    JSON.stringify(r)
      .toLowerCase()
      .includes(s.toLowerCase())
  );

  return (
    <div className="catalog-table">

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
            onChange={(e) => setS(e.target.value)}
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
      <div className="catalog-table__scroll">
        <table className="catalog-table__table">

          <thead>
            <tr>
              {cols.map(([h]) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {shown.map((r, i) => (
              <tr
                key={r.id ?? i}
                className={tone?.(r)}
              >
                {cols.map(([h, fn]) => (
                  <td key={h}>{fn(r)}</td>
                ))}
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

    </div>
  );
}
