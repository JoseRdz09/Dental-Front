
import type { Batch, Product, Report } from "../types/types";

import { useState, useEffect } from "react";
import { money, day, daysLeft } from "../utils/utils";
import { Table } from "../components/Table";
import { useData } from "../hooks/useData";

// ========================================
// EXISTENCIAS
// ========================================

export function Stock() {
  const {
    data: rows,
    loading,
    error,
  } = useData<Product[]>("inventory/stock");

  const low = (r: Product) =>
    +(r.available || 0) <= +r.min_stock;

  if (loading && !rows) return <p>Cargando inventario...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <Table
      rows={rows ?? []}
      tone={(r) => low(r) ? "warn" : ""}
      cols={[
        ["Producto", (r) => r.name],
        ["Disponible", (r) => `${+(r.available || 0)} ${r.unit}`],
        ["Total con caducados", (r) => +(r.total || 0)],
        ["Mínimo", (r) => +r.min_stock],
        ["Estado", (r) => low(r) ? "Reabastecer" : "Suficiente"],
      ]}
    />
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

  const rows = (all ?? []).filter(
    (b) => b.expires_at && daysLeft(b.expires_at) <= days
  );

  if (loading && !all) return <p>Cargando lotes...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <>
      <label>
        Caducan en los próximos

        <select
          value={days}
          onChange={(e) => setDays(+e.target.value)}
        >
          {[30, 60, 90, 180, 365].map((d) => (
            <option key={d} value={d}>
              {d} días
            </option>
          ))}
        </select>
      </label>

      <Table
        rows={rows}
        tone={(r) =>
          daysLeft(r.expires_at!) < 0
            ? "bad"
            : daysLeft(r.expires_at!) <= 30
              ? "warn"
              : ""
        }
        cols={[
          ["Producto", (r) => r.product.name],
          ["Lote", (r) => r.lot],
          ["Vence", (r) => day(r.expires_at!)],
          ["Cantidad", (r) => +r.quantity],
          [
            "Estado",
            (r) =>
              daysLeft(r.expires_at!) < 0
                ? "Caducado"
                : `${daysLeft(r.expires_at!)} días`,
          ],
        ]}
      />
    </>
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

  const [submitted, setSubmitted] = useState({
    from: "",
    to: "",
  });

  const params = new URLSearchParams();

  if (submitted.from) params.set("from", submitted.from);
  if (submitted.to) params.set("to", submitted.to);

  const queryString = params.toString();

  const {
    data: d,
    loading,
    error,
  } = useData<Report>(
    `inventory/reports${queryString ? `?${queryString}` : ""}`
  );

  const applyFilters = () => {
    setSubmitted(q);
  };

  // Aplicar filtros automáticamente
  useEffect(() => {
    setSubmitted(q);
  }, [q.from, q.to]);

  if (loading && !d) return <p>Cargando reportes...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <>
      <div className="range">
        {(
          [
            ["from", "Desde"],
            ["to", "Hasta"],
          ] as const
        ).map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              type="date"
              value={q[k]}
              onChange={(e) =>
                setQ((prev) => ({
                  ...prev,
                  [k]: e.target.value,
                }))
              }
            />
          </label>
        ))}
      </div>

      {d && (
        <p className="totals">
          Valor del inventario: <b>{money(d.value)}</b>
          <br />
          Consumo del periodo: <b>{money(d.consumed)}</b>
        </p>
      )}

      <h2>Productos más utilizados</h2>

      <Table
        rows={d?.top ?? []}
        cols={[
          ["Producto", (r) => r.name],
          ["Cantidad usada", (r) => `${+r.used} ${r.unit}`],
          ["Costo", (r) => money(r.cost)],
        ]}
      />
    </>
  );
}
