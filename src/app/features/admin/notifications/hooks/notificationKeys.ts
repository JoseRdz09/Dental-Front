import type { TabKey } from '../types/NotificationsTypes';

export const notificationKeys = {
  all: ['notifications'] as const,

  lists: () => [...notificationKeys.all, 'list'] as const,

  list: (
    tab: TabKey,
    params: Record<string, unknown>,
    page: number,
  ) => [...notificationKeys.lists(), tab, params, page] as const,

  summaries: () => [...notificationKeys.all, 'summary'] as const,
};