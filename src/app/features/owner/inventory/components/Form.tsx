import type { ChangeEvent, FormEvent } from 'react';
import type { Field, Values } from '../types/types';
type Props = { fields: Field[]; initial?: Values; onSave: (f: Values) => Promise<void>; button?: string };
import { useState } from 'react';

// Campo: [clave, etiqueta, tipo u opciones, opcional]
export function Form({ fields, initial = {}, onSave, button = 'Guardar' }: Props) {
  const [f, set] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await onSave(f); set({}); } catch (err) { alert((err as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit}>
      {fields.map(([k, label, type = 'text', optional]) => {
        const p = { required: !optional, value: String(f[k] ?? ''), onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set({ ...f, [k]: e.target.value }) };
        return (
          <label key={k}>{label}
            {Array.isArray(type)
              ? <select {...p}><option value="">Elegir…</option>{type.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              : <input type={type} step="0.01" {...p} />}
          </label>
        );
      })}
      <button disabled={busy}>{busy ? 'Guardando…' : button}</button>
    </form>
  );
}
