import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { followupService } from '../../follow-up/services/FollowupService';
import { renderTemplatePreview } from '../../follow-up/utils/WhatsAppPreview';
import { getErrorMessage } from '../../notifications/utils/NotificationsUtils';

// AJUSTA la ruta a tu useAuth.
import { useAuth } from '../../../auth/hooks/useAuth';

// ============================================
// CONFIGURACIÓN DE CACHÉ
// ============================================

const TEMPLATES_STALE_TIME = 1000 * 60 * 5; // 5 minutos

const TEMPLATES_GC_TIME = 1000 * 60 * 30; // 30 minutos

// Clave compartida entre seguimiento y notificaciones.
// Incluye la clínica: cada clínica tiene sus propias plantillas.
export const whatsAppTemplatesKey = (
  clinicId: number | undefined,
  category?: string,
) => ['whatsapp-templates', clinicId, category ?? 'follow_up'] as const;

// ============================================
// HOOK PRINCIPAL
// ============================================

/**
 * Plantillas, selección, vista previa y envío de WhatsApp.
 */
export function useWhatsAppComposer(
  patientId: number,
  appointmentId: number | undefined,
  category: string | undefined,
  open: boolean,
  variables: Record<string, string>,
) {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { activeClinic } = useAuth();
  const clinicId = activeClinic?.id;

  // ============================================
  // CONSULTA DE PLANTILLAS
  // ============================================

  const query = useQuery({
    queryKey: whatsAppTemplatesKey(clinicId, category),

    queryFn: () =>
      followupService.getWhatsAppTemplates(
        clinicId!,
        category ?? 'follow_up',
      ),

    enabled: open && Boolean(clinicId),

    staleTime: TEMPLATES_STALE_TIME,

    gcTime: TEMPLATES_GC_TIME,

    refetchOnWindowFocus: false,

    retry: 1,
  });

  const templates = query.data?.templates ?? null;

  const clinicName = query.data?.clinicName ?? '';

  // ============================================
  // PLANTILLA SELECCIONADA
  // ============================================

  const selected =
    templates?.find((t) => t.id === selectedId) ??
    templates?.[0] ??
    null;

  // ============================================
  // VISTA PREVIA
  // ============================================

  const preview = useMemo(
    () =>
      selected
        ? renderTemplatePreview(selected.body ?? '', {
            ...variables,
            clinic_name: clinicName,
          })
        : null,
    [selected, variables, clinicName],
  );

  // ============================================
  // GENERAR ENLACE WHATSAPP
  // ============================================

  const link = useMutation({
    mutationFn: (templateId: number) => {
      if (!clinicId) {
        throw new Error('No hay una clínica activa seleccionada.');
      }

      return followupService.createWhatsAppLink({
        patient_id: patientId,
        clinic_id: clinicId,
        template_id: templateId,
        appointment_id: appointmentId,
      });
    },
  });

  // ============================================
  // LIMPIAR ESTADO AL CERRAR MODAL
  // ============================================

  useEffect(() => {
    if (!open) {
      setSelectedId(null);
      link.reset();
    }
  }, [open, link.reset]);

  // ============================================
  // REINTENTAR CARGA
  // ============================================

  const retry = () => {
    void query.refetch();
  };

  // ============================================
  // ENVIAR / ABRIR WHATSAPP
  // ============================================

  async function send(onDone: () => void) {
    if (!selected || link.isPending) return;

    // Abrir pestaña inmediatamente para evitar bloqueo de popup.
    const win = window.open('', '_blank');

    try {
      const { url } = await link.mutateAsync(selected.id);

      if (win) {
        win.opener = null;
        win.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener');
      }

      onDone();
    } catch {
      win?.close();
    }
  }

  // ============================================
  // RESULTADO
  // ============================================

  const missingClinic = open && !clinicId;

  return {
    // Plantillas
    templates,

    clinicName,

    loading: Boolean(clinicId) && query.isPending,
    fetching: query.isFetching,

    loadError: missingClinic
      ? 'No hay una clínica activa seleccionada.'
      : query.isError
        ? getErrorMessage(
            query.error,
            'No se pudieron cargar las plantillas.',
          )
        : null,

    retry,

    // Selección
    selectedId: selected?.id ?? null,
    select: setSelectedId,

    // Vista previa
    preview,

    // Envío
    sending: link.isPending,

    sendError: link.isError
      ? getErrorMessage(
          link.error,
          'No se pudo abrir WhatsApp.',
        )
      : null,

    send,
  };
}

export type WhatsAppComposer = ReturnType<
  typeof useWhatsAppComposer
>;