import type { ReactNode } from 'react';
export type Col<T> = [title: string, render: (row: T) => ReactNode];
type Props<T> = { cols: Col<T>[]; rows?: T[] | null; tone?: (row: T) => string };
import { useState } from 'react';

export function Table<T extends { id?: number }>({ cols, rows, tone }: Props<T>) {
  const [s, setS] = useState('');
  if (!rows) return <p>Cargando…</p>;
  const shown = rows.filter(r => JSON.stringify(r).toLowerCase().includes(s.toLowerCase()));
  return (
    <>
      <input className="search" placeholder="Buscar" value={s} onChange={e => setS(e.target.value)} />
      <div className="scroll"><table>
        <thead><tr>{cols.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{shown.map((r, i) => <tr key={r.id ?? i} className={tone?.(r)}>{cols.map(([h, fn]) => <td key={h}>{fn(r)}</td>)}</tr>)}</tbody>
      </table></div>
      {!shown.length && <p>Sin registros todavía.</p>}
    </>
  );
}
