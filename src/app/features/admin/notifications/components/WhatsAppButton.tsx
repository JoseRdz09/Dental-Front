import { useCallback, useRef, useState } from 'react';
import { useWhatsAppComposer } from '../hooks/useWhatsAppComposer';
import { WhatsAppModal } from './WhatsAppModal';
import '../css/whatsapp-modal.css';

const NO_VARS: Record<string, string> = {};

type Props = {
  patientId: number;
  patientName?: string | null;
  appointmentId?: number;
  category?: string; // confirmation, reminder, follow_up, ...
  variables?: Record<string, string>; // datos para la vista previa ({{patient_name}}, etc.)
  label?: string;
  disabled?: boolean;
  disabledReason?: string; // tooltip cuando está deshabilitado
  onSent?: () => void; // se llama al abrir WhatsApp (para refrescar listas)
};

export function WhatsAppButton({
  patientId,
  patientName,
  appointmentId,
  category,
  variables = NO_VARS,
  label = 'WhatsApp',
  disabled,
  disabledReason,
  onSent,
}: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const composer = useWhatsAppComposer(patientId, appointmentId, category, open, variables);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="sg-btn nt-whatsapp-button"
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.26-1.38A9.9 9.9 0 1 0 12.04 2Zm0 18.1c-1.5 0-2.9-.4-4.1-1.1l-.3-.18-3.1.82.83-3.03-.2-.31A8.1 8.1 0 1 1 12.04 20.1Z" />
        </svg>
        <span>{label}</span>
      </button>

      {open && (
        <WhatsAppModal
          composer={composer}
          patientName={patientName}
          actionLabel={label}
          onClose={close}
          onSend={() =>
            composer.send(() => {
              setOpen(false);
              onSent?.();
            })
          }
        />
      )}
    </>
  );
}
