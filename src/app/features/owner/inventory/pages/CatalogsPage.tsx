
import { useQuery } from "@tanstack/react-query";

import type {
  Category,
  Option,
  Product,
  Supplier,
} from "../types/types";

import { opts } from "../utils/utils";
import { api } from "../services/api";
import { Catalog } from "../components/Catalog";
import { useAuth } from "../../../auth/hooks/useAuth";

import "../css/CatalogsPage.css";

// ========================================
// ESTADOS REUTILIZABLES
// ========================================

function CatalogStatus({
  children,
  type = "info",
}: {
  children: React.ReactNode;
  type?: "info" | "error";
}) {
  return (
    <div
      className={`catalog-pages__status catalog-pages__status--${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

function CatalogLoading({ children }: { children: React.ReactNode }) {
  return (
    <CatalogStatus>
      <span className="catalog-pages__loader" />
      {children}
    </CatalogStatus>
  );
}

// ========================================
// CATEGORÍAS
// ========================================

export const Categories = () => (
  <div className="catalog-pages">
    <Catalog<Category>
      path="categories"
      fields={[
        ["name", "Nombre"],
        ["description", "Descripción", "text", true],
      ]}
      cols={[
        ["Nombre", (r) => r.name],
        ["Descripción", (r) => r.description],
      ]}
    />
  </div>
);

// ========================================
// PROVEEDORES
// ========================================

export const Suppliers = () => (
  <div className="catalog-pages">
    <Catalog<Supplier>
      path="suppliers"
      fields={[
        ["name", "Nombre"],
        ["contact", "Contacto", "text", true],
        ["phone", "Teléfono", "tel", true],
        ["email", "Correo", "email", true],
        ["address", "Dirección", "text", true],
      ]}
      cols={[
        ["Nombre", (r) => r.name],
        ["Contacto", (r) => r.contact],
        ["Teléfono", (r) => r.phone],
        ["Correo", (r) => r.email],
        ["Dirección", (r) => r.address],
      ]}
    />
  </div>
);

// ========================================
// PRODUCTOS
// ========================================

export function Products() {
  const {
    activeClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id;

  const {
    data: cats = [],
    isLoading,
    isError,
    error,
  } = useQuery<Category[]>({
    queryKey: ["inventory", "categories", clinicId],
    queryFn: () =>
      api<Category[]>(
        `inventory/categories?clinic_id=${clinicId}`
      ),
    enabled: !authLoading && !!clinicId,
  });

  if (authLoading) {
    return (
      <div className="catalog-pages">
        <CatalogLoading>
          Cargando sesión...
        </CatalogLoading>
      </div>
    );
  }

  if (!clinicId) {
    return (
      <div className="catalog-pages">
        <CatalogStatus>
          Debes seleccionar una clínica activa.
        </CatalogStatus>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="catalog-pages">
        <CatalogLoading>
          Cargando categorías...
        </CatalogLoading>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="catalog-pages">
        <CatalogStatus type="error">
          {error instanceof Error
            ? error.message
            : "Error al cargar las categorías."}
        </CatalogStatus>
      </div>
    );
  }

  return (
    <div className="catalog-pages">
      <Catalog<Product>
        path="products"
        fields={[
          ["code", "Código"],
          ["name", "Nombre"],
          ["category_id", "Categoría", opts(cats)],
          [
            "type",
            "Tipo",
            ["material", "medicamento", "insumo"].map(
              (x): Option => [x, x]
            ),
          ],
          ["unit", "Unidad (pieza, caja, ml)"],
          ["min_stock", "Existencia mínima", "number"],
        ]}
        cols={[
          ["Código", (r) => r.code],
          ["Nombre", (r) => r.name],
          [
            "Categoría",
            (r) =>
              cats.find((c) => c.id === r.category_id)?.name ??
              "Sin categoría",
          ],
          ["Tipo", (r) => r.type],
          ["Unidad", (r) => r.unit],
        ]}
      />
    </div>
  );
}
