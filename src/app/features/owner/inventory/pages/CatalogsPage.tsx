
import { useQuery } from "@tanstack/react-query";

import type {
  Category,
  CatalogOption,
  Option,
  Product,
  Supplier,
} from "../types/types";

import { opts } from "../utils/utils";
import { api } from "../services/inventoryService";
import { Catalog } from "../components/Catalog";
import type { CatalogEditorProps } from "../components/Catalog";
import { Form } from "../components/Form";
import { useAuth } from "../../../auth/hooks/useAuth";
import LoadingScreenMin from "../../../../../assets/shared/components/LoadingScreenMin";

import "../css/CatalogsPage.css";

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

function ProductEditor(props: CatalogEditorProps) {
  const { activeClinic, loading: authLoading } = useAuth();
  const clinicId = activeClinic?.id;

  const {
    data: cats = [],
    isPending,
    isLoadingError,
    error,
  } = useQuery<CatalogOption[]>({
    queryKey: ["inventory", "categories", clinicId, "options"],
    queryFn: () =>
      api<CatalogOption[]>(
        `inventory/categories?clinic_id=${clinicId}&view=options`
      ),
    enabled: !authLoading && !!clinicId,
  });

  if (isPending) {
    return <LoadingScreenMin variant="section" />;
  }

  if (isLoadingError) {
    return (
      <div className="catalog-pages__status catalog-pages__status--error" role="alert">
        {error instanceof Error ? error.message : "Error al cargar las categorías."}
      </div>
    );
  }

  const productTypes: Option[] = [
    ["material", "Material"],
    ["medicamento", "Medicamento"],
    ["insumo", "Insumo"],
  ];

  return (
    <Form
      {...props}
      fields={[
        ["code", "Código"],
        ["name", "Nombre"],
        ["category_id", "Categoría", opts(cats)],
        ["type", "Tipo", productTypes],
        ["unit", "Unidad (pieza, caja, ml)"],
        ["min_stock", "Existencia mínima", "number"],
      ]}
    />
  );
}

type CatalogProduct = Product & { category: CatalogOption | null };

export function Products() {
  return (
    <div className="catalog-pages">
      <Catalog<CatalogProduct>
        path="products"
        editor={ProductEditor}
        cols={[
          ["Código", (r) => r.code],
          ["Nombre", (r) => r.name],
          ["Categoría", (r) => r.category?.name ?? "Sin categoría"],
          ["Tipo", (r) => r.type],
          ["Unidad", (r) => r.unit],
        ]}
      />
    </div>
  );
}
