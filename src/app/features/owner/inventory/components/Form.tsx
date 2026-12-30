
import type { ChangeEvent, FormEvent } from "react";
import type { Field, Values } from "../types/types";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { inventoryError } from "../services/inventoryService";

import "../css/Form.css";

type Props = {
  fields: Field[];
  initial?: Values;
  onSave: (f: Values) => Promise<void>;
  button?: string;
};

export function Form({
  fields,
  initial,
  onSave,
  button = "Guardar",
}: Props) {
  const [f, set] = useState<Values>(() => initial ?? {});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    set(initial ?? {});
  }, [initial]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    if (busy) return;

    setBusy(true);

    try {
      await onSave(f);
      set(initial ?? {});
    } catch (error) {
      toast.error(inventoryError(error, "No se pudo guardar el registro."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="catalog-form" onSubmit={submit}>
      <div className="catalog-form__fields">
        {fields.map(([k, label, type = "text", optional]) => {
          const p = {
            required: !optional,
            value: String(f[k] ?? ""),
            onChange: (
              e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
            ) => {
              const value = e.target.value;

              set((prev) => ({
                ...prev,
                [k]:
                  !Array.isArray(type) &&
                  type === "number" &&
                  value !== ""
                    ? Number(value)
                    : value,
              }));
            },
          };

          return (
            <label className="catalog-form__field" key={k}>
              {label}

              {Array.isArray(type) ? (
                <select className="catalog-form__control" {...p}>
                  <option value="">Elegir…</option>

                  {type.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="catalog-form__control"
                  type={type}
                  step={type === "number" ? "0.01" : undefined}
                  {...p}
                />
              )}
            </label>
          );
        })}
      </div>

      <div className="catalog-form__footer">
        <button
          className="catalog-form__submit"
          type="submit"
          disabled={busy}
        >
          {busy ? "Guardando…" : button}
        </button>
      </div>
    </form>
  );
}
