
import type { Batch, Product, Report } from "../types/types";

import { useState } from "react";
import { money, day, daysLeft } from "../utils/utils";
import { Table } from "../components/Table";
import { useData } from "../hooks/useData";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

import "../css/QueriesPage.css";

// ========================================
// EXISTENCIAS
// ========================================

export function Stock() {
  const {
    data: rows,
    loading,
    error,
  } = useData<Product[]>("inventory/stock");

  const low = (product: Product) =>
    Number(product.available || 0) <= Number(product.min_stock);

  if (loading && !rows) {
    return <LoadingScreen variant="section" />;
  }

  if (error) {
    return <p className="queries-state queries-state--error" role="alert">{error}</p>;
  }

  return (
    <section className="queries-page">
      <div className="queries-page__table">
        <Table
          rows={rows ?? []}
          tone={(product) => low(product) ? "warn" : ""}
          cols={[
            ["Producto", (product) => product.name],
            [
              "Disponible",
              (product) => `${Number(product.available || 0)} ${product.unit}`,
            ],
            [
              "Total con caducados",
              (product) => Number(product.total || 0),
            ],
            ["Mínimo", (product) => Number(product.min_stock)],
            [
              "Estado",
              (product) => low(product) ? "Reabastecer" : "Suficiente",
            ],
          ]}
        />
      </div>
    </section>
  );
}

// ========================================
// CADUCIDADES
// ========================================

export function Expirations() {
  const {
    data: all,
    loading,
    error,
  } = useData<Batch[]>("inventory/batches");

  const [days, setDays] = useState(90);

  const rows = (all ?? []).filter((batch) => {
    if (!batch.expires_at) return false;

    // Incluye lotes caducados y los próximos a vencer.
    return daysLeft(batch.expires_at) <= days;
  });

  if (loading && !all) {
    return <LoadingScreen variant="section" />;
  }

  if (error) {
    return <p className="queries-state queries-state--error" role="alert">{error}</p>;
  }

  return (
    <section className="queries-page">

      <div className="queries-page__filters">
        <div className="queries-page__field">
          <label htmlFor="expiration-days">
            Mostrar caducidades
          </label>

          <select
            id="expiration-days"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {[30, 60, 90, 180, 365].map((value) => (
              <option key={value} value={value}>
                Próximos {value} días
              </option>
            ))}
          </select>
        </div>

        <span className="queries-page__count">
          {rows.length} {rows.length === 1 ? "lote encontrado" : "lotes encontrados"}
        </span>
      </div>

      <div className="queries-page__table">
        <Table
          rows={rows}
          tone={(batch) => {
            const remaining = daysLeft(batch.expires_at!);

            return remaining < 0
              ? "bad"
              : remaining <= 30
                ? "warn"
                : "";
          }}
          cols={[
            ["Producto", (batch) => batch.product.name],
            ["Lote", (batch) => batch.lot],
            ["Vence", (batch) => day(batch.expires_at!)],
            ["Cantidad", (batch) => Number(batch.quantity)],
            [
              "Estado",
              (batch) => {
                const remaining = daysLeft(batch.expires_at!);

                return remaining < 0
                  ? "Caducado"
                  : remaining === 0
                    ? "Caduca hoy"
                    : `${remaining} días`;
              },
            ],
          ]}
        />
      </div>
    </section>
  );
}

// ========================================
// REPORTES
// ========================================

export function Reports() {
  const [q, setQ] = useState({
    from: "",
    to: "",
  });

  // Construir parámetros de consulta
  const params = new URLSearchParams();

  if (q.from) params.set("from", q.from);
  if (q.to) params.set("to", q.to);

  const queryString = params.toString();

  const {
    data: report,
    loading,
    error,
  } = useData<Report>(
    `inventory/reports${queryString ? `?${queryString}` : ""}`
  );

  if (loading && !report) {
    return <LoadingScreen variant="section" />;
  }

  if (error) {
    return <p className="queries-state queries-state--error" role="alert">{error}</p>;
  }

  return (
    <section className="queries-page">

      {/* FILTROS DE FECHA */}

      <div className="queries-page__filters queries-page__filters--dates">
        <div className="queries-page__field">
          <label htmlFor="report-from">
            Desde
          </label>

          <input
            id="report-from"
            type="date"
            value={q.from}
            max={q.to || undefined}
            onChange={(e) =>
              setQ((prev) => ({
                ...prev,
                from: e.target.value,
              }))
            }
          />
        </div>

        <div className="queries-page__field">
          <label htmlFor="report-to">
            Hasta
          </label>

          <input
            id="report-to"
            type="date"
            value={q.to}
            min={q.from || undefined}
            onChange={(e) =>
              setQ((prev) => ({
                ...prev,
                to: e.target.value,
              }))
            }
          />
        </div>
      </div>

      {/* INDICADORES */}

      <div className="queries-page__metrics">
        <article className="queries-page__metric">
          <span className="queries-page__metric-label">
            Valor del inventario
          </span>

          <strong>
            {money(report?.value ?? 0)}
          </strong>

          <span className="queries-page__metric-description">
            Valor actual registrado
          </span>
        </article>

        <article className="queries-page__metric queries-page__metric--consumption">
          <span className="queries-page__metric-label">
            Consumo del periodo
          </span>

          <strong>
            {money(report?.consumed ?? 0)}
          </strong>

          <span className="queries-page__metric-description">
            Costo de productos consumidos
          </span>
        </article>
      </div>

      {/* PRODUCTOS MÁS UTILIZADOS */}

      <div className="queries-page__section">
        <div className="queries-page__section-header">
          <div>
            <h3>Productos más utilizados</h3>
            <p>Detalle de los productos con mayor consumo en el periodo.</p>
          </div>
        </div>

        <div className="queries-page__table">
          <Table
            rows={report?.top ?? []}
            cols={[
              ["Producto", (product) => product.name],
              [
                "Cantidad usada",
                (product) => `${Number(product.used)} ${product.unit}`,
              ],
              ["Costo", (product) => money(product.cost)],
            ]}
          />
        </div>
      </div>
    </section>
  );
}
