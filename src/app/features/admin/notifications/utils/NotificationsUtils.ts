import type { Filters, NotificationRow, TabKey } from '../types/NotificationsTypes';

export function formatDateTime(iso: string, timeZone: string) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  }).format(d);
  const time = new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(d);
  return { date, time };
}

export function formatRemaining(minutes: number) {
  if (minutes < 60) return `En ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `En ${hours} h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `En ${days} d ${restHours} h` : `En ${days} d`;
}

export function formatContacted(iso: string | null, timeZone: string) {
  if (!iso) return 'Sin contactar';
  const { date, time } = formatDateTime(iso, timeZone);
  return `${date}, ${time}`;
}

export function formatContactCount(count: number) {
  return count === 1 ? '1 mensaje' : `${count} mensajes`;
}

/** Convierte los filtros de UI en query params según la pestaña activa. */
export function buildListParams(tab: TabKey, filters: Filters): Record<string, unknown> {
  if (tab === 'reminders') {
    return { window: filters.reminderWindow, only_unsent: filters.onlyUnsent ? 1 : 0 };
  }
  if (tab === 'unconfirmed' && filters.withinHours) {
    return { within_hours: Number(filters.withinHours) };
  }
  return {};
}

export function getErrorMessage(error: unknown, fallback: string) {
  const e = error as { response?: { data?: { message?: string } } };
  return e?.response?.data?.message ?? fallback;
}

export function getInitials(name: string | null) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

/** Números de página con puntos suspensivos: 1 … 4 5 6 … 12 */
export function getPageItems(current: number, last: number): (number | 'dots')[] {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);

  const items: (number | 'dots')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(last - 1, current + 1);

  if (start > 2) items.push('dots');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < last - 1) items.push('dots');
  items.push(last);

  return items;
}

/**
 * Variables de la cita para la vista previa del mensaje de WhatsApp.
 * El nombre de la clínica lo agrega useWhatsAppComposer (viene con las plantillas).
 */
export function buildTemplateVars(row: NotificationRow, timeZone: string): Record<string, string> {
  const d = new Date(row.start_at);
  const date = new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(d);
  const time = new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(d);

  return {
    patient_name: row.patient.name ?? '',
    dentist_name: row.dentist?.name ?? '',
    appointment_date: date,
    appointment_time: `${time} h`,
  };
}
