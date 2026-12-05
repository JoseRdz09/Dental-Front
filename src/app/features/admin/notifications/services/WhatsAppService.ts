import { api } from '../../../../../lib/axios';
import type {
  WhatsAppLinkPayload,
  WhatsAppLinkResult,
  WhatsAppTemplate,
  WhatsAppTemplatesResult,
} from '../../follow-up/types/FollowupTypes';

const BASE = '/api/admin/whatsapp';

export const whatsAppService = {
  async getTemplates(category: string): Promise<WhatsAppTemplatesResult> {
    const { data } = await api.get<{
      data: WhatsAppTemplate[];
      meta: { clinic_name: string };
    }>(`${BASE}/templates`, { params: { category } });

    return { templates: data.data, clinicName: data.meta.clinic_name };
  },

  async createLink(payload: WhatsAppLinkPayload): Promise<WhatsAppLinkResult> {
    const { data } = await api.post<{ data: WhatsAppLinkResult }>(`${BASE}/link`, payload);
    return data.data;
  },
};