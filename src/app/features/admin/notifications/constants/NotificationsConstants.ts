import type { Filters, TabKey } from '../types/NotificationsTypes';

export const TAB_CONFIG: Record<
  TabKey,
  { category: string; action: string; emptyTitle: string; empty: string }
> = {
  confirmations: {
    category: 'confirmation',
    action: 'Pedir confirmación',
    emptyTitle: 'Todo al día',
    empty: 'No hay citas pendientes de confirmar.',
  },
  reminders: {
    category: 'reminder',
    action: 'Enviar recordatorio',
    emptyTitle: 'Sin recordatorios pendientes',
    empty: 'No hay recordatorios por enviar.',
  },
  unconfirmed: {
    category: 'confirmation',
    action: 'Volver a contactar',
    emptyTitle: 'Sin citas por confirmar',
    empty: 'Todos los pacientes contactados ya confirmaron.',
  },
};

export const DEFAULT_FILTERS: Filters = {
  reminderWindow: 'tomorrow',
  onlyUnsent: true,
  withinHours: '',
};