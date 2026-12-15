
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  Batch,
  Movement,
  Product,
  Purchase,
  Supplier,
  Values,
} from "../types/types";

import { api } from "../services/api";
import { money, day, today, opts, lotName } from "../utils/utils";
import { Form } from "../components/Form";
import { Table } from "../components/Table";

// ========================================
// COMPRAS
// ========================================

export function Purchases() {
  const queryClient = useQueryClient();

  // Consultas
  const { data: rows = [], isLoading } = useQuery<Purchase[]>({
    queryKey: ["inventory", "purchases"],
    queryFn: () => api<Purchase[]>("inventory/purchases"),
  });

  const { data: sup = [] } = useQuery<Supplier[]>({
    queryKey: ["inventory", "suppliers"],
    queryFn: () => api<Supplier[]>("inventory/suppliers"),
  });

  const { data: pro = [] } = useQuery<Product[]>({
    queryKey: ["inventory", "products"],
    queryFn: () => api<Product[]>("inventory/products"),
  });

  // Registrar compra
  const purchaseMutation = useMutation({
    mutationFn: (values: Values) =>
      api("inventory/purchases", "POST", values),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory", "purchases"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "batches"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "stock"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "reports"] }),
      ]);
    },
  });

  const save = async (values: Values) => {
    try {
      await purchaseMutation.mutateAsync(values);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar la compra."
      );
    }
  };

  if (isLoading) return <p>Cargando compras...</p>;

  return (
    <>
      <Form
        button="Registrar compra"
        initial={{ date: today() }}
        onSave={save}
        fields={[
          ["supplier_id", "Proveedor", opts(sup)],
          ["date", "Fecha", "date"],
          ["invoice", "Factura", "text", true],
          ["product_id", "Producto", opts(pro)],
          ["lot", "Lote"],
          ["expires_at", "Caducidad", "date", true],
          ["quantity", "Cantidad", "number"],
          ["unit_cost", "Costo unitario", "number"],
        ]}
      />

      <Table
        rows={rows}
        cols={[
          ["Fecha", (r) => day(r.date)],
          ["Proveedor", (r) => r.supplier?.name ?? "Sin proveedor"],
          ["Factura", (r) => r.invoice],
          [
            "Producto",
            (r) =>
              r.batches
                ?.map((b) => `${b.product.name} (lote ${b.lot})`)
                .join(", ") ?? "",
          ],
          ["Total", (r) => money(r.total)],
        ]}
      />
    </>
  );
}

// ========================================
// MOVIMIENTOS
// ========================================

export function Movements() {
  const queryClient = useQueryClient();

  // Consultas
  const { data: rows = [], isLoading } = useQuery<Movement[]>({
    queryKey: ["inventory", "movements"],
    queryFn: () => api<Movement[]>("inventory/movements"),
  });

  const { data: lots = [] } = useQuery<Batch[]>({
    queryKey: ["inventory", "batches"],
    queryFn: () => api<Batch[]>("inventory/batches"),
  });

  // Registrar salida o ajuste
  const movementMutation = useMutation({
    mutationFn: ({
      path,
      values,
    }: {
      path: "output" | "adjust";
      values: Values;
    }) => {
      const product_id = lots.find(
        (b) => b.id === Number(values.batch_id)
      )?.product_id;

      return api(`inventory/${path}`, "POST", {
        ...values,
        product_id,
      });
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory", "movements"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "batches"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "stock"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "reports"] }),
      ]);
    },
  });

  const send =
    (path: "output" | "adjust", extra?: Values) =>
    async (values: Values) => {
      try {
        await movementMutation.mutateAsync({
          path,
          values: { ...values, ...extra },
        });
      } catch (error) {
        alert(
          error instanceof Error
            ? error.message
            : "No se pudo registrar el movimiento."
        );
      }
    };

  if (isLoading) return <p>Cargando movimientos...</p>;

  return (
    <>
      <h2>Salida (merma o caducado)</h2>

      <Form
        button="Registrar salida"
        onSave={send("output", { type: "salida" })}
        fields={[
          ["batch_id", "Lote", opts(lots, lotName)],
          ["quantity", "Cantidad", "number"],
          ["note", "Motivo"],
        ]}
      />

      <h2>Ajuste por conteo físico</h2>

      <Form
        button="Ajustar"
        onSave={send("adjust")}
        fields={[
          ["batch_id", "Lote", opts(lots, lotName)],
          ["counted", "Cantidad contada", "number"],
          ["note", "Motivo"],
        ]}
      />

      <h2>Historial</h2>

      <Table
        rows={rows}
        cols={[
          [
            "Fecha",
            (r) => new Date(r.created_at).toLocaleString("es-MX"),
          ],
          ["Tipo", (r) => r.type],
          ["Producto", (r) => r.product.name],
          ["Lote", (r) => r.batch?.lot ?? "Sin lote"],
          ["Cantidad", (r) => +r.quantity],
          ["Nota", (r) => r.note || r.treatment],
        ]}
      />
    </>
  );
}

// ========================================
// CONSUMOS
// ========================================

export function Consumption() {
  const queryClient = useQueryClient();

  // Consultas
  const { data: pro = [] } = useQuery<Product[]>({
    queryKey: ["inventory", "products"],
    queryFn: () => api<Product[]>("inventory/products"),
  });

  const { data: mov = [], isLoading } = useQuery<Movement[]>({
    queryKey: ["inventory", "movements"],
    queryFn: () => api<Movement[]>("inventory/movements"),
  });

  // Registrar consumo
  const consumptionMutation = useMutation({
    mutationFn: (values: Values) =>
      api("inventory/output", "POST", {
        ...values,
        type: "consumo",
      }),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["inventory", "movements"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "batches"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "stock"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "reports"] }),
      ]);
    },
  });

  const save = async (values: Values) => {
    try {
      await consumptionMutation.mutateAsync(values);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el consumo."
      );
    }
  };

  if (isLoading) return <p>Cargando consumos...</p>;

  return (
    <>
      <Form
        button="Registrar consumo"
        onSave={save}
        fields={[
          ["treatment", "Tratamiento"],
          ["patient", "Paciente", "text", true],
          ["product_id", "Material", opts(pro)],
          ["quantity", "Cantidad", "number"],
        ]}
      />

      <Table
        rows={mov.filter((m) => m.type === "consumo")}
        cols={[
          [
            "Fecha",
            (r) => new Date(r.created_at).toLocaleDateString("es-MX"),
          ],
          ["Tratamiento", (r) => r.treatment],
          ["Paciente", (r) => r.patient],
          ["Material", (r) => r.product.name],
          ["Lote", (r) => r.batch?.lot ?? "Sin lote"],
          ["Cantidad", (r) => -Number(r.quantity)],
        ]}
      />
    </>
  );
}
