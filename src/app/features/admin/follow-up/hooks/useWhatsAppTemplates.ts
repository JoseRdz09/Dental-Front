import { useQuery } from '@tanstack/react-query';

import { followupService } from '../services/FollowupService';
import { useAuth } from '../../../auth/hooks/useAuth';

export function useWhatsAppTemplates(category = 'follow_up', enabled = true) {
  const { activeClinic } = useAuth();
  const clinicId = activeClinic?.id;

  const query = useQuery({
    queryKey: ['whatsapp-templates', clinicId, category],
    queryFn: () => followupService.getWhatsAppTemplates(clinicId!, category),
    enabled: Boolean(clinicId) && enabled,
    staleTime: 5 * 60 * 1000,
  });

  return {
    templates: query.data?.templates ?? [],
    clinicName: query.data?.clinicName ?? '',
    loading: Boolean(clinicId) && enabled && query.isPending,
    error: query.error,
  };
}