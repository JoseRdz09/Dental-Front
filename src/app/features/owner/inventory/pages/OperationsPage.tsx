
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
import { useAuth } from "../../../auth/hooks/useAuth";

import "../css/OperationsPages.css"

// ========================================
// COMPRAS
// ========================================

export function Purchases() {
  const queryClient = useQueryClient();

  const {
    activeClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id;

  // Consultas
  const { data: rows = [], isLoading } = useQuery<Purchase[]>({
    queryKey: ["inventory", "purchases", clinicId],
    queryFn: () =>
      api<Purchase[]>(`inventory/purchases?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  const { data: sup = [] } = useQuery<Supplier[]>({
    queryKey: ["inventory", "suppliers", clinicId],
    queryFn: () =>
      api<Supplier[]>(`inventory/suppliers?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  const { data: pro = [] } = useQuery<Product[]>({
    queryKey: ["inventory", "products", clinicId],
    queryFn: () =>
      api<Product[]>(`inventory/products?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  // Registrar compra
  const purchaseMutation = useMutation({
    mutationFn: (values: Values) =>
      api("inventory/purchases", "POST", {
        ...values,
        clinic_id: clinicId,
      }),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["inventory", "purchases", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "batches", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "stock", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "reports", clinicId],
        }),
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

  if (authLoading) return <p>Cargando sesión...</p>;

  if (!clinicId) {
    return <p>Debes seleccionar una clínica activa.</p>;
  }

  if (isLoading) return <p>Cargando compras...</p>;

  return (
    <div className="operations-page">
      <section className="operations-section">
        <div className="operations-section__header">
          <div>
            <h2>Registrar compra</h2>
            <p>Ingresa los datos del proveedor y los productos adquiridos.</p>
          </div>
        </div>

        <div className="operations-card">
          <Form
            key={clinicId}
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
        </div>
      </section>

      <section className="operations-section operations-history">
        <div className="operations-section__header">
          <div>
            <h2>Historial de compras</h2>
            <p>Consulta las compras registradas en esta clínica.</p>
          </div>
          <span className="operations-section__count">
            {rows.length} registros
          </span>
        </div>

        <div className="operations-card">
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
        </div>
      </section>
    </div>
  );
}

// ========================================
// MOVIMIENTOS
// ========================================

export function Movements() {
  const queryClient = useQueryClient();

  const {
    activeClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id;

  // Consultas
  const { data: rows = [], isLoading } = useQuery<Movement[]>({
    queryKey: ["inventory", "movements", clinicId],
    queryFn: () =>
      api<Movement[]>(`inventory/movements?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  const { data: lots = [] } = useQuery<Batch[]>({
    queryKey: ["inventory", "batches", clinicId],
    queryFn: () =>
      api<Batch[]>(`inventory/batches?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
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
        clinic_id: clinicId,
      });
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["inventory", "movements", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "batches", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "stock", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "reports", clinicId],
        }),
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

  if (authLoading) return <p>Cargando sesión...</p>;

  if (!clinicId) {
    return <p>Debes seleccionar una clínica activa.</p>;
  }

  if (isLoading) return <p>Cargando movimientos...</p>;

  return (
    <div className="operations-page">

      <section className="operations-section">
        <div className="operations-section__header">
          <div>
            <h2>Administrar existencias</h2>
            <p>
              Registra salidas o corrige las cantidades después
              de un conteo físico.
            </p>
          </div>
        </div>

        <div className="operations-grid">
          <article className="operations-card">
            <div className="operations-card__heading">
              <div>
                <h3>Salida de inventario</h3>
                <p>Merma, caducidad u otra salida.</p>
              </div>
            </div>

            <Form
              key={`${clinicId}-output`}
              button="Registrar salida"
              onSave={send("output", { type: "salida" })}
              fields={[
                ["batch_id", "Lote", opts(lots, lotName)],
                ["quantity", "Cantidad", "number"],
                ["note", "Motivo"],
              ]}
            />
          </article>

          <article className="operations-card">
            <div className="operations-card__heading">
              <div>
                <h3>Ajuste de inventario</h3>
                <p>Actualiza las existencias según el conteo físico.</p>
              </div>
            </div>

            <Form
              key={`${clinicId}-adjust`}
              button="Aplicar ajuste"
              onSave={send("adjust")}
              fields={[
                ["batch_id", "Lote", opts(lots, lotName)],
                ["counted", "Cantidad contada", "number"],
                ["note", "Motivo"],
              ]}
            />
          </article>
        </div>
      </section>

      <section className="operations-section operations-history">
        <div className="operations-section__header">
          <div>
            <h2>Historial de movimientos</h2>
            <p>Consulta las entradas, salidas y ajustes registrados.</p>
          </div>
          <span className="operations-section__count">
            {rows.length} registros
          </span>
        </div>

        <div className="operations-card">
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
        </div>
      </section>
    </div>
  );
}

// ========================================
// CONSUMOS
// ========================================

export function Consumption() {
  const queryClient = useQueryClient();

  const {
    activeClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id;

  // Consultas
  const { data: pro = [] } = useQuery<Product[]>({
    queryKey: ["inventory", "products", clinicId],
    queryFn: () =>
      api<Product[]>(`inventory/products?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  const { data: mov = [], isLoading } = useQuery<Movement[]>({
    queryKey: ["inventory", "movements", clinicId],
    queryFn: () =>
      api<Movement[]>(`inventory/movements?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  // Registrar consumo
  const consumptionMutation = useMutation({
    mutationFn: (values: Values) =>
      api("inventory/output", "POST", {
        ...values,
        type: "consumo",
        clinic_id: clinicId,
      }),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["inventory", "movements", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "batches", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "stock", clinicId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["inventory", "reports", clinicId],
        }),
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

  if (authLoading) return <p>Cargando sesión...</p>;

  if (!clinicId) {
    return <p>Debes seleccionar una clínica activa.</p>;
  }

  if (isLoading) return <p>Cargando consumos...</p>;

  return (
    <div className="operations-page">
      <section className="operations-section">
        <div className="operations-section__header">
          <div>
            <h2>Registrar consumo</h2>
            <p>
              Relaciona el material utilizado con el tratamiento
              y el paciente.
            </p>
          </div>
        </div>

        <div className="operations-card">
          <Form
            key={clinicId}
            button="Registrar consumo"
            onSave={save}
            fields={[
              ["treatment", "Tratamiento"],
              ["patient", "Paciente", "text", true],
              ["product_id", "Material", opts(pro)],
              ["quantity", "Cantidad", "number"],
            ]}
          />
        </div>
      </section>

      <section className="operations-section operations-history">
        <div className="operations-section__header">
          <div>
            <h2>Historial de consumos</h2>
            <p>Materiales utilizados en los tratamientos.</p>
          </div>
          <span className="operations-section__count">
            {mov.filter((m) => m.type === "consumo").length} registros
          </span>
        </div>

        <div className="operations-card">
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
        </div>
      </section>
  </div>
);
}
