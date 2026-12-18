import { useMutation, useQueryClient } from '@tanstack/react-query';
import { followupService } from '../services/FollowupService';
import type { PendingPatient } from '../types/FollowupTypes';

// AJUSTA la ruta a donde está tu useAuth.
import { useAuth } from '../../../auth/hooks/useAuth';

// Tiempo durante el cual se reutiliza un enlace ya generado.
const LINK_STALE_TIME = 1000 * 60 * 5; // 5 min

export const whatsAppLinkKey = (
  patientId: number,
  templateId?: number,
  clinicId?: number,
) =>
  ['whatsapp-link', clinicId, patientId, templateId ?? 'follow_up'] as const;

type ApiError = Error & {
  response?: {
    data?: {
      message?: string;
      errors?: Record<string, string[] | string>;
    };
  };
};

export function useFollowupWhatsApp(
  onOpened: (patient: PendingPatient) => void,
) {
  const queryClient = useQueryClient();

  const { activeClinic } = useAuth();
  const clinicId = activeClinic?.id;

  const mutation = useMutation({
    mutationFn: async ({
      patient,
      templateId,
    }: {
      patient: PendingPatient;
      templateId?: number;
    }) => {
      if (!clinicId) {
        throw new Error('No hay una clínica activa seleccionada.');
      }

      return queryClient.fetchQuery({
        queryKey: whatsAppLinkKey(patient.patient_id, templateId, clinicId),
        queryFn: () =>
          followupService.createWhatsAppLink({
            patient_id: patient.patient_id,
            clinic_id: clinicId, // AJUSTA al nombre que pida el backend
            ...(templateId
              ? { template_id: templateId }
              : { category: 'follow_up' }),
          }),
        staleTime: LINK_STALE_TIME,
      });
    },
  });

  const open = (patient: PendingPatient, templateId?: number) => {
    const win = window.open('', '_blank'); // síncrono al clic

    mutation.mutate(
      { patient, templateId },
      {
        onSuccess: ({ url }) => {
          if (win) win.location.href = url;
          else window.location.href = url;
          onOpened(patient);
        },
        onError: (err) => {
          win?.close();
          console.error('WhatsApp:', (err as ApiError).response?.data ?? err);
        },
      },
    );
  };

  const apiError = mutation.error as ApiError | null;
  const data = apiError?.response?.data;

  // Muestra el detalle de validación del 422 si el backend lo envía.
  const validation = data?.errors
    ? Object.values(data.errors).flat().join(' ')
    : '';

  const error = apiError
    ? validation ||
      data?.message ||
      (!apiError.response ? apiError.message : 'No se pudo abrir WhatsApp.')
    : null;

  return {
    open,
    loadingId: mutation.isPending
      ? mutation.variables?.patient.patient_id ?? null
      : null,
    error,
  };
}