import { useMutation, useQueryClient } from '@tanstack/react-query';
import { followupService } from '../services/FollowupService';
import type { PendingPatient } from '../types/FollowupTypes';

// Tiempo durante el cual se reutiliza un enlace ya generado
// para el mismo paciente + plantilla (evita POST repetidos).
const LINK_STALE_TIME = 1000 * 60 * 5; // 5 min

export const whatsAppLinkKey = (
  patientId: number,
  templateId?: number,
) =>
  ['whatsapp-link', patientId, templateId ?? 'follow_up'] as const;

export function useFollowupWhatsApp(
  onOpened: (patient: PendingPatient) => void,
) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      patient,
      templateId,
    }: {
      patient: PendingPatient;
      templateId?: number;
    }) =>
      // fetchQuery devuelve el valor cacheado si aún es "fresh";
      // si no, ejecuta la petición y la guarda en caché.
      queryClient.fetchQuery({
        queryKey: whatsAppLinkKey(patient.patient_id, templateId),
        queryFn: () =>
          followupService.createWhatsAppLink({
            patient_id: patient.patient_id,
            ...(templateId
              ? { template_id: templateId }
              : { category: 'follow_up' }),
          }),
        staleTime: LINK_STALE_TIME,
      }),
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
        onError: () => win?.close(),
      },
    );
  };

  const error =
    (mutation.error as { response?: { data?: { message?: string } } })
      ?.response?.data?.message ??
    (mutation.isError ? 'No se pudo abrir WhatsApp.' : null);

  return {
    open,
    loadingId: mutation.isPending
      ? mutation.variables?.patient.patient_id ?? null
      : null,
    error,
  };
}