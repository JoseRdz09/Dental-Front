import axios from 'axios';
import type { PendingPatient } from '../types/FollowupTypes';

export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Sin registro';

  // Normalizar formato PostgreSQL a ISO 8601
  const normalized = value
    .replace(' ', 'T')
    .replace(/([+-]\d{2})$/, '$1:00');

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(date);
}

/** Fecha local de hoy en formato YYYY-MM-DD (para el min del input date). */
export function todayLocal(): string {
  return new Date().toLocaleDateString('en-CA');
}

/** Extrae un mensaje legible de un error de axios / Laravel (422 con errors, o message). */
export function getErrorMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    const firstValidation = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    return firstValidation ?? data?.message ?? 'Error de servidor';
  }
  return e instanceof Error ? e.message : 'Error de servidor';
}

export function formatTimeSince(days: number | null): string {
  if (days == null) return '—';
  if (days < 30) return `${days} día${days === 1 ? '' : 's'}`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} ${months === 1 ? 'mes' : 'meses'}`;

  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = `${years} ${years === 1 ? 'año' : 'años'}`;
  return rest ? `${y} y ${rest} ${rest === 1 ? 'mes' : 'meses'}` : y;
}

export function urgencyClass(days: number | null): string {
  if (days == null) return 'urg-low';
  if (days >= 180) return 'urg-high';
  if (days >= 90) return 'urg-mid';
  return 'urg-low';
}

/** Link de WhatsApp con el mensaje prellenado (asume México si el número tiene 10 dígitos). */
export function buildWhatsappUrl(p: PendingPatient, clinicName: string): string {
  let digits = (p.phone ?? '').replace(/\D/g, '');
  if (digits.length === 10) digits = `52${digits}`;

  const name = p.first_name?.trim() || '';
  const message =
    `Hola ${name}, te escribimos de ${clinicName}. ` +
    `Han pasado ${formatTimeSince(p.days_since_last_visit)} desde tu última visita y ` +
    `queremos saber cómo estás. ¿Te gustaría agendar una cita de revisión?`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}