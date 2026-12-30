
import { useState } from "react";
import type { ComponentProps, ComponentType } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import LoadingScreen from "../../../../../assets/shared/components/LoadingScreen";

import { Plus, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import type { Col } from "./Table";
import type { Field, Values } from "../types/types";

import { api, inventoryError } from "../services/inventoryService";
import { Form } from "./Form";
import { Table } from "./Table";
import { ModalForm } from "./ModalForm";
import { useAuth } from "../../../auth/hooks/useAuth";

import "../css/Catalog.css";

export type CatalogEditorProps = Omit<ComponentProps<typeof Form>, "fields">;

type Props<T> = {
  path: string;
  cols: Col<T>[];
} & (
  | { fields: Field[]; editor?: never }
  | { fields?: never; editor: ComponentType<CatalogEditorProps> }
);

const EMPTY_VALUES: Values = {};

export function Catalog<T extends { id: number; name: string }>({
  path,
  fields,
  editor: Editor,
  cols,
}: Props<T>) {
  const [edit, setEdit] = useState<T | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const queryClient = useQueryClient();

  const {
    activeClinic,
    loading: authLoading,
  } = useAuth();

  const clinicId = activeClinic?.id;

  const endpoint = `inventory/${path.replace(/^\/+/, "")}`;

  const queryKey = ["inventory", path, clinicId];
  const refreshCatalog = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      ...(path === "categories"
        ? [queryClient.invalidateQueries({ queryKey: ["inventory", "products", clinicId] })]
        : []),
    ]);
  };

  const {
    data: rows = [],
    isLoading,
    isError,
    error,
  } = useQuery<T[]>({
    queryKey,
    queryFn: () =>
      api<T[]>(`${endpoint}?clinic_id=${clinicId}`),
    enabled: !authLoading && !!clinicId,
  });

  // ========================================
  // MUTATIONS
  // ========================================

  const saveMutation = useMutation({
    mutationFn: (values: Values) =>
      api(
        edit ? `${endpoint}/${edit.id}` : endpoint,
        edit ? "PUT" : "POST",
        {
          ...values,
          clinic_id: clinicId,
        }
      ),

    onSuccess: refreshCatalog,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      api(
        `${endpoint}/${id}?clinic_id=${clinicId}`,
        "DELETE"
      ),

    onSuccess: refreshCatalog,
  });

  // ========================================
  // ACCIONES
  // ========================================

  const openCreate = () => {
    setEdit(null);
    setModalOpen(true);
  };

  const openEdit = (row: T) => {
    setEdit(row);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saveMutation.isPending) return;

    setModalOpen(false);
    setEdit(null);
  };

  const save = async (values: Values) => {
    await saveMutation.mutateAsync(values);

    toast.success(edit ? "Registro actualizado." : "Registro creado.");
    setModalOpen(false);
    setEdit(null);
  };

  const remove = async (row: T) => {
    if (!confirm(`¿Borrar ${row.name}?`)) return;

    try {
      await deleteMutation.mutateAsync(row.id);
      toast.success("Registro eliminado.");
    } catch (error) {
      toast.error(inventoryError(error, "No se pudo eliminar el registro."));
    }
  };

  // ========================================
  // ESTADOS
  // ========================================

  if (authLoading) {
    return <LoadingScreen variant="section" />;
  }

  if (!clinicId) {
    return (
      <div className="catalog__status catalog__status--info">
        Debes seleccionar una clínica activa.
      </div>
    );
  }

  if (isLoading) {
    return <LoadingScreen variant="section" />;
  }

  if (isError) {
    return (
      <div
        className="catalog__status catalog__status--error"
        role="alert"
      >
        {error instanceof Error
          ? error.message
          : "Error al cargar los registros."}
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  const editorKey = `${clinicId}-${edit?.id ?? "new"}`;
  const editorProps: CatalogEditorProps = {
    initial: (edit as Values | null) ?? EMPTY_VALUES,
    onSave: save,
    button: saveMutation.isPending ? "Guardando..." : edit ? "Guardar cambios" : "Guardar registro",
  };

  return (
    <section className="catalog">

      {/* ENCABEZADO */}
      <div className="catalog__toolbar">
        <div>
          <h2 className="catalog__toolbar-title">
            Registros
          </h2>

          <p className="catalog__toolbar-description">
            Administra los registros de tu clínica.
          </p>
        </div>

        <button
          type="button"
          className="catalog__add"
          onClick={openCreate}
        >
          <Plus size={18} />
          <span>Agregar</span>
        </button>
      </div>

      {/* TABLA */}
      <div className="catalog__table">
        <Table
          rows={rows}
          cols={[
            ...cols,
            [
              "Acciones",
              (row) => (
                <div className="catalog__actions">
                  <button
                    type="button"
                    className="catalog__action catalog__action--edit"
                    onClick={() => openEdit(row)}
                    aria-label={`Editar ${row.name}`}
                    title="Editar"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="catalog__action catalog__action--delete"
                    disabled={deleteMutation.isPending}
                    onClick={() => remove(row)}
                    aria-label={`Eliminar ${row.name}`}
                    title="Eliminar"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            ],
          ]}
        />
      </div>

      {/* MODAL */}
      <ModalForm
        open={modalOpen}
        title={edit ? "Editar registro" : "Nuevo registro"}
        description={
          edit
            ? "Modifica la información del registro."
            : "Completa los campos para agregar un nuevo registro."
        }
        onClose={closeModal}
      >
        {Editor ? (
          <Editor key={editorKey} {...editorProps} />
        ) : (
          <Form key={editorKey} fields={fields} {...editorProps} />
        )}
      </ModalForm>

    </section>
  );
}
