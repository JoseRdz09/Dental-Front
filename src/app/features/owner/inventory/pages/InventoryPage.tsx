
import { useState } from "react";
import type { ComponentType } from "react";

import {
  Package,
  Tags,
  Truck,
  ShoppingCart,
  ArrowLeftRight,
  ClipboardList,
  Boxes,
  CalendarClock,
  ChartColumnIncreasing,
} from "lucide-react";

import {
  Categories,
  Suppliers,
  Products,
} from "./CatalogsPage";

import {
  Purchases,
  Movements,
  Consumption,
} from "./OperationsPage";

import {
  Stock,
  Expirations,
  Reports,
} from "../pages/Queries";

import { ClinicSelector } from "../components/ClinicSelector";
import { useAuth } from "../../../auth/hooks/useAuth";

import "../css/InventoryPage.css";
import "../css/InventoryResponsive.css";

type InventoryPageName =
  | "Productos"
  | "Categorías"
  | "Proveedores"
  | "Compras"
  | "Movimientos"
  | "Consumo"
  | "Existencias"
  | "Caducidades"
  | "Reportes";

const pages: Record<InventoryPageName, ComponentType> = {
  Productos: Products,
  Categorías: Categories,
  Proveedores: Suppliers,
  Compras: Purchases,
  Movimientos: Movements,
  Consumo: Consumption,
  Existencias: Stock,
  Caducidades: Expirations,
  Reportes: Reports,
};

const sections = [
   {
    title: "Consultas",
    items: [
      { label: "Existencias", icon: Boxes },
      { label: "Caducidades", icon: CalendarClock },
      { label: "Reportes", icon: ChartColumnIncreasing },
    ],
  },
  {
    title: "Operaciones",
    items: [
      { label: "Compras", icon: ShoppingCart },
      { label: "Movimientos", icon: ArrowLeftRight },
      { label: "Consumo", icon: ClipboardList },
    ],
  },
  {
    title: "Catálogo",
    items: [
      { label: "Productos", icon: Package },
      { label: "Categorías", icon: Tags },
      { label: "Proveedores", icon: Truck },
    ],
  },
] satisfies {
  title: string;
  items: {
    label: InventoryPageName;
    icon: typeof Package;
  }[];
}[];

const descriptions: Record<InventoryPageName, string> = {
  Productos: "Administra los materiales y productos de tu inventario.",
  Categorías: "Organiza los productos mediante categorías.",
  Proveedores: "Administra la información de tus proveedores.",
  Compras: "Registra las adquisiciones y entradas de materiales.",
  Movimientos: "Controla las salidas y ajustes de existencias.",
  Consumo: "Registra los materiales utilizados en tratamientos.",
  Existencias: "Consulta las cantidades disponibles en inventario.",
  Caducidades: "Supervisa los lotes y sus fechas de vencimiento.",
  Reportes: "Consulta información y movimientos del inventario.",
};

export default function InventoryPage() {
  const { activeClinic } = useAuth();
  const [page, setPage] = useState<InventoryPageName>("Existencias");

  const Page = pages[page];

  return (
    <div className="inventory">
      {/* Encabezado */}
      <header className="inventory__header">
        <div className="inventory__heading">
          <div className="inventory__heading-icon">
            <Package size={22} />
          </div>

          <div>
            <span className="inventory__eyebrow">
              ADMINISTRACIÓN
            </span>

            <h1>Inventario</h1>

            <p>Control y administración de materiales.</p>
          </div>
        </div>

        <div className="inventory__clinic">
          <ClinicSelector />
        </div>
      </header>

      {/* Navegación */}
      <nav
        className="inventory__navigation"
        aria-label="Secciones de inventario"
      >
        <label className="inventory__section-picker">
          <span>Vista de inventario</span>
          <select value={page} onChange={(event) => setPage(event.target.value as InventoryPageName)}>
            {sections.map((section) => (
              <optgroup key={section.title} label={section.title}>
                {section.items.map(({ label }) => <option key={label} value={label}>{label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="inventory__navigation-groups">
          {sections.map((section) => (
            <div
              className="inventory__group"
              key={section.title}
            >
              <span className="inventory__group-title">
                {section.title}
              </span>

              <div className="inventory__group-items">
                {section.items.map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    className={`inventory__tab ${
                      page === label
                        ? "inventory__tab--active"
                        : ""
                    }`}
                    aria-current={page === label ? "page" : undefined}
                    onClick={() => setPage(label)}
                  >
                    <Icon size={16} strokeWidth={1.9} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* Contenido */}
      <main className="inventory__main">
        <div className="inventory__page-heading">
          <div>
            <h2>{page}</h2>
            <p>{descriptions[page]}</p>
          </div>
        </div>

        <div className="inventory__page-content" key={`${page}-${activeClinic?.id ?? "none"}`}>
          <Page />
        </div>
      </main>
    </div>
  );
}
