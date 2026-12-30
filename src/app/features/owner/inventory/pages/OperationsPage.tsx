
import { useState } from "react";
import type { ComponentProps } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import type {
  Batch,
  CatalogOption,
  ConsumptionMovement,
  Movement,
  Purchase,
  Values,
} from "../types/types";

import { api } from "../services/inventoryService";
import { money, day, today, opts, lotName } from "../utils/utils";
import { Form } from "../components/Form";
import { Table } from "../components/Table";
import { ModalForm } from "../components/ModalForm";
import { useAuth } from "../../../auth/hooks/useAuth";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";
import LoadingScreenMin from "../../../../../assets/shared/components/LoadingScreenMin";

import "../css/OperationsPages.css";

function OperationForm({
  loading,
  error,
  ...props
}: ComponentProps<typeof Form> & { loading: boolean; error: boolean }) {
  if (error) return <p role="alert">No se pudieron cargar las opciones del formulario.</p>;
  if (loading) return <LoadingScreenMin variant="section" />;

  return <Form {...props} />;
}

// ========================================
// COMPRAS
// ========================================

export function Purchases() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [purchaseInitial, setPurchaseInitial] = useState(() => ({ date: today() }));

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

  const suppliers = useQuery<CatalogOption[]>({
    queryKey: ["inventory", "suppliers", clinicId, "options"],
    queryFn: () =>
      api<CatalogOption[]>(`inventory/suppliers?clinic_id=${clinicId}&view=options`),
    enabled: !authLoading && !!clinicId && modalOpen,
  });

  const products = useQuery<CatalogOption[]>({
    queryKey: ["inventory", "products", clinicId, "options"],
    queryFn: () =>
      api<CatalogOption[]>(`inventory/products?clinic_id=${clinicId}&view=options`),
    enabled: !authLoading && !!clinicId && modalOpen,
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
    await purchaseMutation.mutateAsync(values);
    toast.success("Compra registrada.");
    setModalOpen(false);
  };

  const closeModal = () => {
    if (purchaseMutation.isPending) return;
    setModalOpen(false);
  };

  if (authLoading) return <LoadingScreen variant="section" />;

  if (!clinicId) {
    return <p>Debes seleccionar una clínica activa.</p>;
  }

  if (isLoading) return <LoadingScreen variant="section" />;

  return (
    <div className="operations-page">
      <section className="operations-section">
        <div className="operations-section__header">
          <div>
            <h2>Compras</h2>
            <p>
              Registra las compras de productos y consulta su historial.
            </p>
          </div>

          <button
            type="button"
            className="operations-button"
            onClick={() => {
              setPurchaseInitial({ date: today() });
              setModalOpen(true);
            }}
          >
            Registrar compra
          </button>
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
                  r.items
                    .map(({ product, product_id, batches }) => {
                      const name = product?.name ?? `Producto #${product_id}`;
                      const lots = batches.map((batch) => batch.lot);

                      if (lots.length === 0) return name;

                      return `${name} (${lots.length === 1 ? "lote" : "lotes"} ${lots.join(", ")})`;
                    })
                    .join(", "),
              ],
              ["Total", (r) => money(r.total)],
            ]}
          />
        </div>
      </section>

      <ModalForm
        open={modalOpen}
        title="Registrar compra"
        description="Ingresa los datos del proveedor y los productos adquiridos."
        onClose={closeModal}
      >
        <OperationForm
          key={clinicId}
          loading={suppliers.isPending || products.isPending}
          error={suppliers.isLoadingError || products.isLoadingError}
          button="Registrar compra"
          initial={purchaseInitial}
          onSave={save}
          fields={[
            ["supplier_id", "Proveedor", opts(suppliers.data ?? [])],
            ["date", "Fecha", "date"],
            ["invoice", "Factura", "text", true],
            ["product_id", "Producto", opts(products.data ?? [])],
            ["lot", "Lote"],
            ["expires_at", "Caducidad", "date", true],
            ["quantity", "Cantidad", "number"],
            ["unit_cost", "Costo unitario", "number"],
          ]}
        />
      </ModalForm>
    </div>
  );
}

// ========================================
// MOVIMIENTOS
// ========================================

export function Movements() {
  const queryClient = useQueryClient();

  const [outputModalOpen, setOutputModalOpen] = useState(false);
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);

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

  const { data: lots = [], isPending: lotsPending, isLoadingError: lotsError } = useQuery<Batch[]>({
    queryKey: ["inventory", "batches", clinicId],
    queryFn: () =>
      api<Batch[]>(`inventory/batches?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId && (outputModalOpen || adjustModalOpen),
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
      await movementMutation.mutateAsync({
        path,
        values: { ...values, ...extra },
      });

      if (path === "output") {
        toast.success("Salida de inventario registrada.");
        setOutputModalOpen(false);
      } else {
        toast.success("Ajuste de inventario aplicado.");
        setAdjustModalOpen(false);
      }
    };

  const closeOutputModal = () => {
    if (movementMutation.isPending) return;
    setOutputModalOpen(false);
  };

  const closeAdjustModal = () => {
    if (movementMutation.isPending) return;
    setAdjustModalOpen(false);
  };

  if (authLoading) return <LoadingScreen variant="section" />;

  if (!clinicId) {
    return <p>Debes seleccionar una clínica activa.</p>;
  }

  if (isLoading) return <LoadingScreen variant="section" />;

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

            <button
              type="button"
              className="operations-button"
              onClick={() => setOutputModalOpen(true)}
            >
              Registrar salida
            </button>
          </article>

          <article className="operations-card">
            <div className="operations-card__heading">
              <div>
                <h3>Ajuste de inventario</h3>
                <p>
                  Actualiza las existencias según el conteo físico.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="operations-button operations-button--secondary"
              onClick={() => setAdjustModalOpen(true)}
            >
              Aplicar ajuste
            </button>
          </article>
        </div>
      </section>

      <section className="operations-section operations-history">
        <div className="operations-section__header">
          <div>
            <h2>Historial de movimientos</h2>
            <p>
              Consulta las entradas, salidas y ajustes registrados.
            </p>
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
              ["Producto", (r) => r.product?.name ?? `Producto #${r.product_id}`],
              ["Lote", (r) => r.batch?.lot ?? "Sin lote"],
              ["Cantidad", (r) => +r.quantity],
              ["Nota", (r) => r.notes || r.treatment],
            ]}
          />
        </div>
      </section>

      {/* Modal de salida */}
      <ModalForm
        open={outputModalOpen}
        title="Registrar salida de inventario"
        description="Registra la cantidad que se retirará de un lote."
        onClose={closeOutputModal}
      >
        <OperationForm
          key={`${clinicId}-output`}
          loading={lotsPending}
          error={lotsError}
          button="Registrar salida"
          onSave={send("output", { type: "salida" })}
          fields={[
            ["batch_id", "Lote", opts(lots, lotName)],
            ["quantity", "Cantidad", "number"],
            ["note", "Motivo"],
          ]}
        />
      </ModalForm>

      {/* Modal de ajuste */}
      <ModalForm
        open={adjustModalOpen}
        title="Ajustar inventario"
        description="Indica la cantidad real después de realizar el conteo físico."
        onClose={closeAdjustModal}
      >
        <OperationForm
          key={`${clinicId}-adjust`}
          loading={lotsPending}
          error={lotsError}
          button="Aplicar ajuste"
          onSave={send("adjust")}
          fields={[
            ["batch_id", "Lote", opts(lots, lotName)],
            ["counted", "Cantidad contada", "number"],
            ["note", "Motivo"],
          ]}
        />
      </ModalForm>
    </div>
  );
}

// ========================================
// CONSUMOS
// ========================================

export function Consumption() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const {
    activeClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id;

  // Consultas
  const products = useQuery<CatalogOption[]>({
    queryKey: ["inventory", "products", clinicId, "options"],
    queryFn: () =>
      api<CatalogOption[]>(`inventory/products?clinic_id=${clinicId}&view=options`),
    enabled: !authLoading && !!clinicId && modalOpen,
  });

  const { data: consumptions = [], isLoading } = useQuery<ConsumptionMovement[]>({
    queryKey: ["inventory", "movements", clinicId, "consumo"],
    queryFn: () =>
      api<ConsumptionMovement[]>(`inventory/movements?clinic_id=${clinicId}&type=consumo`),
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
    await consumptionMutation.mutateAsync(values);
    toast.success("Consumo registrado.");
    setModalOpen(false);
  };

  const closeModal = () => {
    if (consumptionMutation.isPending) return;
    setModalOpen(false);
  };

  if (authLoading) return <LoadingScreen variant="section" />;

  if (!clinicId) {
    return <p>Debes seleccionar una clínica activa.</p>;
  }

  if (isLoading) return <LoadingScreen variant="section" />;

  return (
    <div className="operations-page">
      <section className="operations-section">
        <div className="operations-section__header">
          <div>
            <h2>Consumos</h2>
            <p>
              Registra los materiales utilizados en los tratamientos.
            </p>
          </div>

          <button
            type="button"
            className="operations-button"
            onClick={() => setModalOpen(true)}
          >
            Registrar consumo
          </button>
        </div>
      </section>

      <section className="operations-section operations-history">
        <div className="operations-section__header">
          <div>
            <h2>Historial de consumos</h2>
            <p>Materiales utilizados en los tratamientos.</p>
          </div>

          <span className="operations-section__count">
            {consumptions.length} registros
          </span>
        </div>

        <div className="operations-card">
          <Table
            rows={consumptions}
            cols={[
              [
                "Fecha",
                (r) => new Date(r.created_at).toLocaleDateString("es-MX"),
              ],
              ["Tratamiento", (r) => r.treatment],
              ["Paciente", (r) => r.patient],
              ["Material", (r) => r.product?.name ?? `Producto #${r.product_id}`],
              ["Lote", (r) => r.batch?.lot ?? "Sin lote"],
              ["Cantidad", (r) => -Number(r.quantity)],
            ]}
          />
        </div>
      </section>

      <ModalForm
        open={modalOpen}
        title="Registrar consumo"
        description="Relaciona el material utilizado con el tratamiento y el paciente."
        onClose={closeModal}
      >
        <OperationForm
          key={clinicId}
          loading={products.isPending}
          error={products.isLoadingError}
          button="Registrar consumo"
          onSave={save}
          fields={[
            ["treatment", "Tratamiento"],
            ["patient", "Paciente", "text", true],
            ["product_id", "Material", opts(products.data ?? [])],
            ["quantity", "Cantidad", "number"],
          ]}
        />
      </ModalForm>
    </div>
  );
}
