
import { api } from '../../../../../lib/axios';

import type {
  NotificationListResponse,
  Summary,
  TabKey,
} from '../types/NotificationsTypes';

const BASE = '/api/admin/notifications';
const PER_PAGE = 20;

export const notificationsService = {
  async list(
    tab: TabKey,
    params: Record<string, unknown>,
    page: number,
    signal?: AbortSignal,
  ): Promise<NotificationListResponse> {
    const { data } = await api.get(`${BASE}/${tab}`, {
      params: {
        page,
        per_page: PER_PAGE,
        ...params,
      },
      signal,
    });

    return data;
  },

  async summary(
    clinicId: number,
    signal?: AbortSignal,
  ): Promise<Summary> {
    const { data } = await api.get(`${BASE}/summary`, {
      params: {
        clinic_id: clinicId,
      },
      signal,
    });

    return data.data;
  },
};
