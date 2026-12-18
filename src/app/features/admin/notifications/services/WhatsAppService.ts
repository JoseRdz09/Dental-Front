
import { api } from '../../../../../lib/axios';

import type {
  WhatsAppLinkPayload,
  WhatsAppLinkResult,
  WhatsAppTemplate,
  WhatsAppTemplatesResult,
} from '../../follow-up/types/FollowupTypes';

const BASE = '/api/admin/whatsapp';

export const whatsAppService = {
  async getTemplates(
    category: string,
    clinicId: number,
  ): Promise<WhatsAppTemplatesResult> {
    const { data } = await api.get<{
      data: WhatsAppTemplate[];
      meta: { clinic_name: string };
    }>(`${BASE}/templates`, {
      params: {
        category,
        clinic_id: clinicId,
      },
    });

    return {
      templates: data.data,
      clinicName: data.meta.clinic_name,
    };
  },

  async createLink(
    payload: WhatsAppLinkPayload,
    clinicId: number,
  ): Promise<WhatsAppLinkResult> {
    const { data } = await api.post<{ data: WhatsAppLinkResult }>(
      `${BASE}/link`,
      {
        ...payload,
        clinic_id: clinicId,
      },
    );

    return data.data;
  },
};
