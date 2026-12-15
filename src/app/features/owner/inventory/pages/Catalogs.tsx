
import {
  useQuery,
} from "@tanstack/react-query";

import type {
  Category,
  Option,
  Product,
  Supplier,
} from "../types/types";

import { opts } from "../utils/utils";
import { api } from "../services/api";
import { Catalog } from "../components/Catalog";

// ========================================
// CATEGORÍAS
// ========================================

export const Categories = () => (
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
);

// ========================================
// PROVEEDORES
// ========================================

export const Suppliers = () => (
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
);

// ========================================
// PRODUCTOS
// ========================================

export function Products() {
  const {
    data: cats = [],
    isLoading,
    isError,
    error,
  } = useQuery<Category[]>({
    queryKey: ["inventory", "categories"],
    queryFn: () => api<Category[]>("inventory/categories"),
  });

  if (isLoading) {
    return <p>Cargando categorías...</p>;
  }

  if (isError) {
    return (
      <p role="alert">
        {error instanceof Error
          ? error.message
          : "Error al cargar las categorías."}
      </p>
    );
  }

  return (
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
          (r) => cats.find((c) => c.id === r.category_id)?.name ?? "Sin categoría",
        ],
        ["Tipo", (r) => r.type],
        ["Unidad", (r) => r.unit],
      ]}
    />
  );
}
