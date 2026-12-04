
import { api } from '../../../../../lib/axios';

import type {
 CreateFollowupPayload,
  FollowupHistory,
  FollowupRecord,
  PendingParams,
  PendingResponse,
  ContactedParams,
  ContactedResponse,
  WhatsAppTemplate,
  WhatsAppLinkPayload,
  WhatsAppLinkResult,
  WhatsAppTemplatesResult,
} from '../types/FollowupTypes';

const BASE = '/api/followups';
const WA_BASE = '/api/admin/whatsapp';

export const followupService = {
  async getPending(params: PendingParams): Promise<PendingResponse> {
    const { data } = await api.get<PendingResponse>(
      `${BASE}/pending`,
      { params },
    );

    return data;
  },

  async getContacted(
    params: ContactedParams,
  ): Promise<ContactedResponse> {
    const { data } = await api.get<ContactedResponse>(
      `${BASE}/contacted`,
      { params },
    );

    return data;
  },

  async getHistory(patientId: number): Promise<FollowupHistory> {
    const { data } = await api.get<FollowupHistory>(
      `${BASE}/patients/${patientId}/history`,
    );

    return data;
  },

  async create(payload: CreateFollowupPayload): Promise<FollowupRecord> {
    const { data } = await api.post<FollowupRecord>(BASE, payload);

    return data;
  },

  async getWhatsAppTemplates(
    category = 'follow_up',
  ): Promise<WhatsAppTemplatesResult> {
    const { data } = await api.get<{
      data: WhatsAppTemplate[];
      meta: { clinic_name: string };
    }>(`${WA_BASE}/templates`, { params: { category } });

    return { templates: data.data, clinicName: data.meta.clinic_name };
  },

  async createWhatsAppLink(
    payload: WhatsAppLinkPayload,
  ): Promise<WhatsAppLinkResult> {
    const { data } = await api.post<{ data: WhatsAppLinkResult }>(
      `${WA_BASE}/link`,
      payload,
    );

    return data.data;
  },
};

