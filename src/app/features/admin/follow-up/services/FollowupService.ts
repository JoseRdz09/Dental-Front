
import { api } from '../../../../../lib/axios';

import type {
  CreateFollowupPayload,
  FollowupHistory,
  FollowupRecord,
  PendingParams,
  PendingResponse,
  ContactedParams,
  ContactedResponse,
} from '../types/FollowupTypes';

const BASE = '/api/followups';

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
};
