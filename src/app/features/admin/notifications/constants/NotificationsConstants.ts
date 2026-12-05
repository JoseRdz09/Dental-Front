import type { Filters, TabKey } from '../types/NotificationsTypes';

export const TAB_CONFIG: Record<
  TabKey,
  { category: string; action: string; emptyTitle: string; empty: string }
> = {
  pending: {
    category: 'confirmation',
    action: 'Pedir confirmación',
    emptyTitle: 'Todo al día',
    empty: 'No hay citas pendientes de confirmar.',
  },
  confirmed: {
    category: 'reminder',
    action: 'Enviar recordatorio',
    emptyTitle: 'Sin recordatorios pendientes',
    empty: 'No hay recordatorios por enviar.',
  },
  completed: {
    category: 'thank_you',
    action: 'Agradecer visita',
    emptyTitle: 'Sin agradecimientos pendientes',
    empty: 'No hay visitas recientes por agradecer.',
  },
  cancelled: {
    category: 'reschedule',
    action: 'Invitar a reagendar',
    emptyTitle: 'Sin citas canceladas',
    empty: 'No hay citas canceladas por contactar.',
  },
};

export const DEFAULT_FILTERS: Filters = {
  reminderWindow: 'all',
  onlyUnsent: true,
};