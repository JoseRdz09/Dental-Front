
import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { Col } from "./Table";
import type { Field, Values } from "../types/types";

import { api } from "../services/api";
import { Form } from "./Form";
import { Table } from "./Table";
import { useAuth } from "../../../auth/hooks/useAuth";

import "../css/Catalog.css";

type Props<T> = {
  path: string;
  fields: Field[];
  cols: Col<T>[];
};

export function Catalog<T extends { id: number; name: string }>({
  path,
  fields,
  cols,
}: Props<T>) {
  const [edit, setEdit] = useState<T | null>(null);

  const queryClient = useQueryClient();

  const { activeClinic, loading: authLoading } = useAuth();

  const clinicId = activeClinic?.id;

  const endpoint = `inventory/${path.replace(/^\/+/, "")}`;

  const queryKey = ["inventory", path, clinicId];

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

    onSuccess: async () => {
      setEdit(null);

      await queryClient.invalidateQueries({
        queryKey,
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      api(
        `${endpoint}/${id}?clinic_id=${clinicId}`,
        "DELETE"
      ),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey,
      });
    },
  });

  const save = async (values: Values) => {
    try {
      await saveMutation.mutateAsync(values);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el registro."
      );
    }
  };

  const remove = async (row: T) => {
    if (!confirm(`¿Borrar ${row.name}?`)) return;

    try {
      await deleteMutation.mutateAsync(row.id);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el registro."
      );
    }
  };

  if (authLoading) {
    return (
      <div className="catalog__status">
        Cargando sesión...
      </div>
    );
  }

  if (!clinicId) {
    return (
      <div className="catalog__status catalog__status--info">
        Debes seleccionar una clínica activa.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="catalog__status">
        Cargando registros...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="catalog__status catalog__status--error" role="alert">
        {error instanceof Error
          ? error.message
          : "Error al cargar los registros."}
      </div>
    );
  }

  return (
    <section className="catalog">

      {/* Formulario */}
      <div className="catalog__form">

        <div className="catalog__form-header">
          <div>
            <h2 className="catalog__form-title">
              {edit ? "Editar registro" : "Nuevo registro"}
            </h2>

            <p className="catalog__form-description">
              {edit
                ? "Modifica la información del registro."
                : "Completa los campos para agregar un nuevo registro."}
            </p>
          </div>

          {edit && (
            <button
              type="button"
              className="catalog__cancel"
              onClick={() => setEdit(null)}
            >
              Cancelar
            </button>
          )}
        </div>

        <Form
          key={`${clinicId}-${edit?.id ?? "new"}`}
          fields={fields}
          initial={edit ?? {}}
          onSave={save}
        />

      </div>

      {/* Tabla */}
      <div className="catalog__table">

        <div className="catalog__table-header">
          <h3 className="catalog__table-title">
            Registros
          </h3>

          <p className="catalog__table-description">
            Administra los registros de tu clínica.
          </p>
        </div>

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
                    onClick={() => setEdit(row)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    className="catalog__action catalog__action--delete"
                    disabled={deleteMutation.isPending}
                    onClick={() => remove(row)}
                  >
                    Borrar
                  </button>

                </div>
              ),
            ],
          ]}
        />

      </div>

    </section>
  );
}
