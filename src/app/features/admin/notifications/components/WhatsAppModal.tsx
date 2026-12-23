import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import LoadingScreenMin from '../../../../../assets/shared/components/LoadingScreenMin';
import type { WhatsAppComposer } from '../hooks/useWhatsAppComposer';

const CATEGORY_LABEL: Record<string, string> = {
  confirmation: 'Confirmación',
  reminder: 'Recordatorio',
  follow_up: 'Seguimiento',
};

const VAR_LABEL: Record<string, string> = {
  clinic_name: 'nombre de la clínica',
  patient_name: 'nombre del paciente',
  dentist_name: 'dentista',
  appointment_date: 'fecha de la cita',
  appointment_time: 'hora de la cita',
};

type Props = {
  composer: WhatsAppComposer;
  patientName?: string | null;
  actionLabel: string;
  onClose: () => void;
  onSend: () => void;
};

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.26-1.38A9.9 9.9 0 1 0 12.04 2Zm0 18.1c-1.5 0-2.9-.4-4.1-1.1l-.3-.18-3.1.82.83-3.03-.2-.31A8.1 8.1 0 1 1 12.04 20.1Zm4.45-6.06c-.25-.12-1.45-.72-1.68-.8-.22-.08-.38-.12-.55.12-.16.25-.63.8-.77.96-.14.17-.28.19-.53.06-.25-.12-1.03-.38-1.96-1.2-.72-.65-1.2-1.44-1.35-1.69-.14-.24-.01-.38.1-.5.11-.11.25-.28.37-.42.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.17 1.73 2.64 4.19 3.7.59.25 1.04.4 1.4.52.59.19 1.12.16 1.54.1.47-.07 1.45-.6 1.65-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.17-.47-.3Z" />
    </svg>
  );
}

export function WhatsAppModal({ composer, patientName, actionLabel, onClose, onSend }: Props) {
  const { templates, loadError, retry, selectedId, select, preview, sending, sendError } = composer;
  const dialogRef = useRef<HTMLDivElement>(null);
  const time = useMemo(
    () => new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false }),
    [],
  );

  // Escape para cerrar, bloqueo de scroll y foco inicial.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="nt-wa-modal-overlay admin-theme"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        className="nt-wa-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nt-wa-modal-title"
        tabIndex={-1}
      >
        <header className="nt-wa-modal-header">
          <div className="nt-wa-modal-icon">
            <WhatsAppIcon />
          </div>
          <div className="nt-wa-modal-heading">
            <h3 id="nt-wa-modal-title">Enviar por WhatsApp</h3>
            <p>{patientName ? `Para ${patientName}` : 'Elige una plantilla y revisa el mensaje'}</p>
          </div>
          <button type="button" className="nt-wa-modal-close" aria-label="Cerrar" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="nt-wa-modal-body">
          <section className="nt-wa-templates" aria-label="Plantillas">
            <span className="nt-wa-section-label">Plantillas</span>

            {loadError ? (
              <div className="nt-wa-state nt-wa-state--error">
                <p>{loadError}</p>
                <button type="button" className="nt-wa-link" onClick={retry}>Reintentar</button>
              </div>
            ) : !templates ? (
              <LoadingScreenMin variant="section" />
            ) : templates.length === 0 ? (
              <div className="nt-wa-state">
                <p>No hay plantillas para esta categoría. Crea una en Plantillas de WhatsApp.</p>
              </div>
            ) : (
              <ul className="nt-wa-template-list" role="listbox" aria-label="Plantillas disponibles">
                {templates.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedId === t.id}
                      disabled={sending}
                      onClick={() => select(t.id)}
                      className={`nt-wa-template ${selectedId === t.id ? 'active' : ''}`}
                    >
                      <span className="nt-wa-template-name">{t.name}</span>
                      <span className="nt-wa-template-category">
                        {CATEGORY_LABEL[t.category] ?? t.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="nt-wa-preview" aria-label="Vista previa" aria-live="polite">
            <span className="nt-wa-section-label">Vista previa</span>
            <div className="nt-wa-chat">
              {preview?.text ? (
                <div className="nt-wa-bubble">
                  <p className="nt-wa-bubble-text">{preview.text}</p>
                  <span className="nt-wa-bubble-time">{time}</span>
                </div>
              ) : (
                <div className="nt-wa-state">
                  <p>
                    {preview
                      ? 'Esta plantilla no tiene contenido.'
                      : 'Selecciona una plantilla para ver el mensaje.'}
                  </p>
                </div>
              )}
            </div>
            {!!preview?.missing.length && (
              <p className="nt-wa-note">
                Se completará al enviar:{' '}
                {preview.missing.map((k) => VAR_LABEL[k] ?? k).join(', ')}.
              </p>
            )}
          </section>
        </div>

        <footer className="nt-wa-modal-footer">
          {sendError && <p className="nt-wa-modal-error" role="alert">{sendError}</p>}
          <div className="nt-wa-modal-actions">
            <button type="button" className="nt-wa-btn nt-wa-btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className="nt-wa-btn nt-wa-btn-primary"
              disabled={selectedId == null || sending}
              onClick={onSend}
            >
              <WhatsAppIcon />
              {sending ? 'Abriendo…' : actionLabel}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
