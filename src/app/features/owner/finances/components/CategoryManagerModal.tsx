import { useState } from "react";
import type { FormEvent } from "react";
import { Power, PowerOff } from "lucide-react";
import toast from "react-hot-toast";
import { useFinanceCategoryMutations } from "../hooks/useFinanceMutations";
import { useFinanceCategories } from "../hooks/useFinanceQueries";
import type { Category } from "../types/financeTypes";
import { errorMessage } from "../utils/financeUtils";
import CategoryLoadStatus from "./CategoryLoadStatus";
import FinanceModal from "./FinanceModal";

export default function CategoryManagerModal({ onClose }: { onClose: () => void }) {
  const categoriesQuery = useFinanceCategories();
  const { createCategory, toggleCategory } = useFinanceCategoryMutations();
  const [name, setName] = useState("");
  const [type, setType] = useState<"fixed" | "variable">("variable");
  const [color, setColor] = useState("#0d9488");

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (createCategory.isPending) return;
    try {
      await createCategory.mutateAsync({ name, type, color });
      setName("");
      toast.success("Categoría creada.");
    } catch (err: unknown) {
      toast.error(errorMessage(err, "No se pudo crear la categoría."));
    }
  };

  const toggle = async (c: Category) => {
    if (toggleCategory.isPending) return;
    try {
      await toggleCategory.mutateAsync(c);
      toast.success(c.is_active ? "Categoría desactivada." : "Categoría activada.");
    } catch (err: unknown) {
      toast.error(errorMessage(err, "No se pudo actualizar la categoría."));
    }
  };

  return (
    <FinanceModal title="Categorías de gasto" onClose={onClose} size="categories">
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

      <div className="fin-modal__footer">
        <button type="button" className="fin-btn fin-btn--ghost" onClick={onClose}>Cerrar</button>
      </div>
    </FinanceModal>
  );
}
