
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

  // Endpoint completo
  const endpoint = `inventory/${path.replace(/^\/+/, "")}`;

  // Consultar registros
  const {
    data: rows = [],
    isLoading,
    isError,
    error,
  } = useQuery<T[]>({
    queryKey: ["inventory", path],
    queryFn: () => api<T[]>(endpoint),
  });

  // Crear o actualizar
  const saveMutation = useMutation({
    mutationFn: (values: Values) =>
      api(
        edit ? `${endpoint}/${edit.id}` : endpoint,
        edit ? "PUT" : "POST",
        values
      ),

    onSuccess: async () => {
      setEdit(null);

      await queryClient.invalidateQueries({
        queryKey: ["inventory", path],
      });
    },
  });

  // Eliminar
  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      api(`${endpoint}/${id}`, "DELETE"),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["inventory", path],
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

  if (isLoading) {
    return <p>Cargando registros...</p>;
  }

  if (isError) {
    return (
      <p role="alert">
        {error instanceof Error
          ? error.message
          : "Error al cargar los registros."}
      </p>
    );
  }

  return (
    <>
      <Form
        key={edit?.id ?? "new"}
        fields={fields}
        initial={edit ?? {}}
        onSave={save}
      />

      {edit && (
        <button
          className="link"
          onClick={() => setEdit(null)}
        >
          Cancelar edición
        </button>
      )}

      <Table
        rows={rows}
        cols={[
          ...cols,
          [
            "Acciones",
            (row) => (
              <>
                <button
                  className="link"
                  onClick={() => setEdit(row)}
                >
                  Editar
                </button>

                <button
                  className="link"
                  disabled={deleteMutation.isPending}
                  onClick={() => remove(row)}
                >
                  Borrar
                </button>
              </>
            ),
          ],
        ]}
      />
    </>
  );
}
