import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { Clinic } from "../../../../../types/auth";
import { useFinanceCategories } from "../hooks/useFinanceQueries";
import type { ExpenseItem, FormValues } from "../types/financeTypes";
import { emptyForm, errorMessage, fromExpense, METHODS } from "../utils/financeUtils";
import CategoryLoadStatus from "./CategoryLoadStatus";
import FinanceModal from "./FinanceModal";

type ExpenseModalProps = {
  clinics: Clinic[];
  initial: ExpenseItem | null;
  saveExpense: (input: { id: number | null; body: Record<string, unknown> }) => Promise<unknown>;
  saving: boolean;
  onClose: () => void;
};

type Field = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

export default function ExpenseFormModal({ clinics, initial, saveExpense, saving, onClose }: ExpenseModalProps) {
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
    <FinanceModal title={initial ? "Editar gasto" : "Agregar gasto"} onClose={onClose} size="lg">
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
    </FinanceModal>
  );
}
