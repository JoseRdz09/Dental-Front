import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { financeApi } from "../Services/financeApi";
import type { Category, Clinic, ExpenseItem, FormValues } from "../types/financeTypes";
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
  size?: "md" | "lg";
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

/* ------------------------- Formulario de gasto ------------------------- */
type ExpenseModalProps = {
  categories: Category[];
  clinics: Clinic[];
  initial: ExpenseItem | null;
  onClose: () => void;
  onSaved: () => void;
};

type Field = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

export function ExpenseFormModal({ categories, clinics, initial, onClose, onSaved }: ExpenseModalProps) {
  const [f, setF] = useState<FormValues>(initial ? fromExpense(initial) : emptyForm());
  const [saving, setSaving] = useState(false);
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
    setSaving(true);
    setError(null);
    try {
      await financeApi.saveExpense(initial?.id ?? null, {
        ...f,
        clinic_id: f.clinic_id || null,
        due_date: f.due_date || null,
      });
      onSaved();
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo guardar el gasto."));
    } finally {
      setSaving(false);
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
          <select required className="fin-input" {...bind("expense_category_id")}>
            <option value="">Selecciona</option>
            {categories.filter((c) => c.is_active).map((c) => (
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

        {error && <p className="fin-alert fin-form__full">{error}</p>}

        <div className="fin-modal__footer fin-form__full">
          <button type="button" className="fin-btn fin-btn--ghost" onClick={onClose}>Cancelar</button>
          <button className="fin-btn fin-btn--primary" disabled={saving}>
            {saving ? "Guardando…" : "Guardar gasto"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------- Gestor de categorías ------------------------- */
type CategoryModalProps = {
  categories: Category[];
  onClose: () => void;
  onChanged: () => void | Promise<void>;
};

export function CategoryManagerModal({ categories, onClose, onChanged }: CategoryModalProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"fixed" | "variable">("variable");
  const [color, setColor] = useState("#0d9488");
  const [error, setError] = useState<string | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await financeApi.createCategory({ name, type, color });
      setName("");
      await onChanged();
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo crear la categoría."));
    }
  };

  const toggle = async (c: Category) => {
    await financeApi.toggleCategory(c);
    await onChanged();
  };

  return (
    <Modal title="Categorías de gasto" onClose={onClose}>
      <ul className="fin-catlist">
        {categories.map((c) => (
          <li key={c.id} className="fin-catlist__row">
            <span className="fin-cats__name">
              <i className="fin-dot" style={{ background: c.color }} />
              <span className={c.is_active ? "" : "is-off"}>{c.name}</span>
              <small className="fin-catlist__type">{c.type === "fixed" ? "fijo" : "variable"}</small>
            </span>
            <button type="button" className="fin-link fin-link--accent" onClick={() => toggle(c)}>
              {c.is_active ? "Desactivar" : "Activar"}
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="fin-catadd">
        <input
          required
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
        <button className="fin-btn fin-btn--primary">Agregar</button>
      </form>

      {error && <p className="fin-alert">{error}</p>}

      <div className="fin-modal__footer">
        <button type="button" className="fin-btn fin-btn--ghost" onClick={onClose}>Cerrar</button>
      </div>
    </Modal>
  );
}
