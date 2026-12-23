import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { Power, PowerOff } from "lucide-react";
import type { Clinic } from "../../../../../types/auth";
import { useFinanceCategoryMutations } from "../hooks/useFinanceMutations";
import { useFinanceCategories } from "../hooks/useFinanceQueries";
import type { Category, ExpenseItem, FormValues } from "../types/financeTypes";
import { emptyForm, errorMessage, fromExpense, METHODS } from "../utils/financeUtils";
import "../css/Modals.css";

/* Contenedor base (uso interno) */
function Modal({
  title,
  onClose,
  size = "md",
  children,
}: {
  title: string;
  onClose: () => void;
  size?: "md" | "lg" | "categories";
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  

  return (
    <div
      className="fin-modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`fin-modal fin-modal--${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className="fin-modal__title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function CategoryLoadStatus({ query }: { query: ReturnType<typeof useFinanceCategories> }) {
  if (query.isPending) return <p role="status">Cargando categorías…</p>;
  if (!query.isError) return null;

  return (
    <div className="fin-alert" role="alert">
      <p>No se pudieron cargar las categorías.</p>
      <button
        type="button"
        className="fin-btn fin-btn--ghost"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Reintentar
      </button>
    </div>
  );
}

/* ------------------------- Formulario de gasto ------------------------- */
type ExpenseModalProps = {
  clinics: Clinic[];
  initial: ExpenseItem | null;
  saveExpense: (input: { id: number | null; body: Record<string, unknown> }) => Promise<unknown>;
  saving: boolean;
  onClose: () => void;
};

type Field = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

export function ExpenseFormModal({ clinics, initial, saveExpense, saving, onClose }: ExpenseModalProps) {
  const categoriesQuery = useFinanceCategories();
  const categories = categoriesQuery.data?.filter((category) => category.is_active) ?? [];
  const [f, setF] = useState<FormValues>(initial ? fromExpense(initial) : emptyForm());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initial && clinics.length > 0 && !f.clinic_id) {
      setF((prev) => ({
        ...prev,
        clinic_id: String(clinics[0].id),
      }));
    }
  }, [clinics, initial, f.clinic_id]);

  /** Enlaza value/onChange de cada campo en una sola línea. */
  const bind = (k: keyof FormValues) => ({
    value: f[k],
    onChange: (e: Field) => setF((p) => ({ ...p, [k]: e.target.value })),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || categories.length === 0) return;
    setError(null);
    try {
      await saveExpense({
        id: initial?.id ?? null,
        body: {
          ...f,
          clinic_id: f.clinic_id || null,
          due_date: f.due_date || null,
        },
      });
      onClose();
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo guardar el gasto."));
    }
  };

  return (
    <Modal title={initial ? "Editar gasto" : "Agregar gasto"} onClose={onClose} size="lg">
      <form onSubmit={submit} className="fin-form">
        <label className="fin-label fin-form__full">
          <span>Descripción</span>
          <input required className="fin-input" {...bind("description")} />
        </label>
        <label className="fin-label">
          <span>Monto</span>
          <input required type="number" step="0.01" min="0.01" className="fin-input" {...bind("amount")} />
        </label>
        <label className="fin-label">
          <span>Categoría</span>
          <select required disabled={categories.length === 0} className="fin-input" {...bind("expense_category_id")}>
            <option value="">Selecciona</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="fin-label">
          <span>Clínica</span>
          <select className="fin-input" {...bind("clinic_id")}>
            {/* Primero aparecen todas las clínicas */}
            {clinics.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}

            {/* Siempre al final */}
            <option value="">
              General (toda la organización)
            </option>
          </select>
        </label>
        <label className="fin-label">
          <span>Proveedor</span>
          <input className="fin-input" {...bind("supplier")} />
        </label>
        <label className="fin-label">
          <span>Fecha del gasto</span>
          <input required type="date" className="fin-input" {...bind("expense_date")} />
        </label>
        <label className="fin-label">
          <span>Estado</span>
          <select className="fin-input" {...bind("status")}>
            <option value="paid">Ya pagado</option>
            <option value="pending">Por pagar</option>
          </select>
        </label>

        {f.status === "pending" ? (
          <label className="fin-label fin-form__full">
            <span>Fecha límite de pago</span>
            <input required type="date" className="fin-input" {...bind("due_date")} />
          </label>
        ) : (
          <label className="fin-label fin-form__full">
            <span>Método de pago</span>
            <select className="fin-input" {...bind("payment_method")}>
              {METHODS.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
        )}

        <label className="fin-label fin-form__full">
          <span>Notas</span>
          <textarea rows={2} className="fin-input" {...bind("notes")} />
        </label>

        {(categoriesQuery.isPending || categoriesQuery.isError || categories.length === 0) && (
          <div className="fin-form__full">
            <CategoryLoadStatus query={categoriesQuery} />
            {categoriesQuery.isSuccess && <p>No hay categorías activas.</p>}
          </div>
        )}
        {error && <p className="fin-alert fin-form__full">{error}</p>}

        <div className="fin-modal__footer fin-form__full">
          <button type="button" className="fin-btn fin-btn--ghost" onClick={onClose}>Cancelar</button>
          <button className="fin-btn fin-btn--primary" disabled={saving || categories.length === 0}>
            {saving ? "Guardando…" : "Guardar gasto"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------- Gestor de categorías ------------------------- */
export function CategoryManagerModal({ onClose }: { onClose: () => void }) {
  const categoriesQuery = useFinanceCategories();
  const { createCategory, toggleCategory } = useFinanceCategoryMutations();
  const [name, setName] = useState("");
  const [type, setType] = useState<"fixed" | "variable">("variable");
  const [color, setColor] = useState("#0d9488");
  const [error, setError] = useState<string | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createCategory.mutateAsync({ name, type, color });
      setName("");
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo crear la categoría."));
    }
  };

  const toggle = async (c: Category) => {
    setError(null);
    try {
      await toggleCategory.mutateAsync(c);
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo actualizar la categoría."));
    }
  };

  return (
    <Modal title="Categorías de gasto" onClose={onClose} size="categories">
      <CategoryLoadStatus query={categoriesQuery} />
      {categoriesQuery.isSuccess && categoriesQuery.data.length === 0 && (
        <p className="fin-empty">Aún no hay categorías registradas.</p>
      )}
      {!!categoriesQuery.data?.length && (
        <ul className="fin-catlist">
          {categoriesQuery.data.map((category) => {
            const action = category.is_active ? "Desactivar" : "Activar";
            const ActionIcon = category.is_active ? PowerOff : Power;
            const isUpdating = toggleCategory.isPending && toggleCategory.variables.id === category.id;

            return (
              <li key={category.id} className="fin-catlist__row">
                <span className="fin-cats__name">
                  <i className="fin-dot" style={{ background: category.color }} aria-hidden="true" />
                  <span className={category.is_active ? "" : "is-off"}>{category.name}</span>
                  <small className="fin-catlist__type">{category.type === "fixed" ? "fijo" : "variable"}</small>
                </span>
                <button
                  type="button"
                  className="fin-btn fin-catlist__action"
                  data-deactivate={category.is_active}
                  aria-label={`${action} ${category.name}`}
                  aria-busy={isUpdating}
                  disabled={toggleCategory.isPending}
                  onClick={() => toggle(category)}
                >
                  <ActionIcon size={14} aria-hidden="true" />
                  {isUpdating ? "Guardando…" : action}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={add} className="fin-catadd">
        <input
          required
          aria-label="Nombre"
          className="fin-input fin-catadd__name"
          placeholder="Nueva categoría"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          className="fin-input"
          value={type}
          onChange={(e) => setType(e.target.value as "fixed" | "variable")}
          aria-label="Tipo"
        >
          <option value="variable">Variable</option>
          <option value="fixed">Fijo</option>
        </select>
        <input
          type="color"
          className="fin-color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          aria-label="Color"
        />
        <button
          type="submit"
          className="fin-btn fin-btn--primary"
          disabled={!categoriesQuery.data || createCategory.isPending}
        >
          {createCategory.isPending ? "Agregando…" : "Agregar"}
        </button>
      </form>

      {error && <p className="fin-alert" role="alert">{error}</p>}

      <div className="fin-modal__footer">
        <button type="button" className="fin-btn fin-btn--ghost" onClick={onClose}>Cerrar</button>
      </div>
    </Modal>
  );
}
