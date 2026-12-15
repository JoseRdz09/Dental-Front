import type { Batch, Decimal, Option } from '../types/types';


export const money = (n: Decimal) => Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

export const day = (s?: string | null) => (s ? s.slice(0, 10) : '—');

export const today = () => new Date().toLocaleDateString('sv');

export const daysLeft = (s: string | null) => Math.round((Date.parse(day(s)) - Date.parse(today())) / 864e5);

export const opts = <T extends { id: number }>(list: T[] | null,
  label: (x: T) => string = x => (x as unknown as { name: string }).name) => (list ?? []).map((x): Option => [x.id, label(x)]);

export const lotName = (b: Batch) => `${b.product.name}, lote ${b.lot} (${+b.quantity})`;
