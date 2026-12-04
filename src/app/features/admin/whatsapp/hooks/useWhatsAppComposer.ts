// import { useEffect, useMemo, useState } from 'react';
// import { useMutation, useQuery } from '@tanstack/react-query';
// import { followupService } from '../../follow-up/services/FollowupService';
// import { renderTemplatePreview } from '../../follow-up/utils/WhatsAppPreview';
// import { getErrorMessage } from '../../notifications/utils/NotificationsUtils';

// const TEMPLATES_STALE_TIME = 1000 * 60 * 5; // 5 min

// // Exportada para poder limpiar la caché al cerrar sesión:
// // queryClient.removeQueries({ queryKey: ['whatsapp-templates'] })
// export const whatsAppTemplatesKey = (category?: string) =>
//   ['whatsapp-templates', category ?? 'follow_up'] as const;

// /** Plantillas, selección, vista previa y envío del modal de WhatsApp. */
// export function useWhatsAppComposer(
//   patientId: number,
//   appointmentId: number | undefined,
//   category: string | undefined,
//   open: boolean,
//   variables: Record<string, string>,
// ) {
//   const [selectedId, setSelectedId] = useState<number | null>(null);

//   // Plantillas + nombre de la clínica (viene en meta.clinic_name)
//   const query = useQuery({
//     queryKey: whatsAppTemplatesKey(category),
//     queryFn: () => followupService.getWhatsAppTemplates(category),
//     enabled: open,
//     staleTime: TEMPLATES_STALE_TIME,
//   });

//   const templates = query.data?.templates ?? null;
//   const clinicName = query.data?.clinicName ?? '';

//   // Si no se eligió ninguna, queda seleccionada la primera.
//   const selected = templates?.find((t) => t.id === selectedId) ?? templates?.[0] ?? null;

//   // Vista previa: se arma en el cliente con los datos de la cita + la clínica.
//   const preview = useMemo(
//     () =>
//       selected
//         ? renderTemplatePreview(selected.body ?? '', { ...variables, clinic_name: clinicName })
//         : null,
//     [selected, variables, clinicName],
//   );

//   // Envío
//   const link = useMutation({
//     mutationFn: (templateId: number) =>
//       followupService.createWhatsAppLink({
//         patient_id: patientId,
//         template_id: templateId,
//         appointment_id: appointmentId,
//       }),
//   });

//   const { reset } = link;
//   useEffect(() => {
//     if (!open) reset();
//   }, [open, reset]);

//   async function send(onDone: () => void) {
//     if (!selected || link.isPending) return;

//     // Abrir la pestaña dentro del click evita el bloqueo de popups.
//     const win = window.open('', '_blank');

//     try {
//       const { url } = await link.mutateAsync(selected.id);
//       if (win) {
//         win.opener = null;
//         win.location.href = url;
//       } else {
//         window.open(url, '_blank', 'noopener');
//       }
//       onDone();
//     } catch {
//       win?.close();
//     }
//   }

//   return {
//     templates,
//     loadError: query.isError ? 'No se pudieron cargar las plantillas.' : null,
//     retry: () => void query.refetch(),
//     selectedId: selected?.id ?? null,
//     select: setSelectedId,
//     preview, // { text, missing } | null
//     sending: link.isPending,
//     sendError: link.isError ? getErrorMessage(link.error, 'No se pudo abrir WhatsApp.') : null,
//     send,
//   };
// }

// export type WhatsAppComposer = ReturnType<typeof useWhatsAppComposer>;