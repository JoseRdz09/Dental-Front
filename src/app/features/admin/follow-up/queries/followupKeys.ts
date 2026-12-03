import type { PendingParams, ContactedParams } from '../types/FollowupTypes';

export const followupKeys = {
  all: ['followups'] as const,

  lists: () => [...followupKeys.all, 'list'] as const,

  list: (params: PendingParams) =>
    [...followupKeys.lists(), params] as const,

  contacted: () => [...followupKeys.all, 'contacted'] as const,

  contactedList: (params: ContactedParams) =>
    [...followupKeys.contacted(), params] as const,

  histories: () => [...followupKeys.all, 'history'] as const,

  history: (patientId: number) =>
    [...followupKeys.histories(), patientId] as const,
};