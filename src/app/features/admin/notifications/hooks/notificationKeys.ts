
import type { TabKey } from '../types/NotificationsTypes';

export const notificationKeys = {
  all: ['notifications'] as const,

  lists: () => [...notificationKeys.all, 'list'] as const,

  list: (
    clinicId: number | null,
    tab: TabKey,
    params: Record<string, unknown>,
    page: number,
  ) => [
    ...notificationKeys.lists(),
    clinicId,
    tab,
    params,
    page,
  ] as const,

  summaries: () => [...notificationKeys.all, 'summary'] as const,

  summary: (clinicId: number | null) => [
    ...notificationKeys.summaries(),
    clinicId,
  ] as const,
};
