
import { useEffect, useMemo, useState } from 'react';
import { renderTemplatePreview } from '../utils/WhatsAppPreview';
import { createPortal } from 'react-dom';

import type {
  PendingPatient,
  WhatsAppTemplate,
} from '../types/FollowupTypes';

// Ajusta esta ruta a la ubicación real de tu LoadingScreen.
import LoadingScreen from '../../../../../assets/shared/components/LoadingScreen';

import '../css/WhatsAppTemplateModal.css';

interface WhatsAppTemplateModalProps {
  patient: PendingPatient;
  templates: WhatsAppTemplate[];
  clinicName: string;
  templatesLoading?: boolean;
  loading?: boolean;
  onClose: () => void;
  onSend: (templateId: number) => void;
}

export default function WhatsAppTemplateModal({
  patient,
  templates,
  clinicName,
  templatesLoading = false,
  loading = false,
  onClose,
  onSend,
}: WhatsAppTemplateModalProps) {
  const [selectedId, setSelectedId] = useState<number | ''>('');

  const patientName =
    [patient.first_name, patient.last_name]
      .filter(Boolean)
      .join(' ') || 'Paciente sin nombre';

  const selectedTemplate = templates.find(
    (template) => template.id === selectedId
  );

  // Bloquear scroll del fondo y cerrar con Escape.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, loading]);

  const handleSend = () => {
    if (
      selectedId === '' ||
      loading ||
      templatesLoading
    ) {
      return;
    }

    onSend(selectedId);
  };

  //Renderizar el mensaje Body
  const preview = useMemo(() => {
    if (!selectedTemplate) return null;

    return renderTemplatePreview(selectedTemplate.body, {
        patient_name: patient.first_name || '',
        patient_full_name: patientName,
        clinic_name: clinicName,
    });
    }, [selectedTemplate, patient.first_name, patientName, clinicName]);

  return createPortal(
    <div
      className="wa-modal-overlay"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onClose();
        }
      }}
    >
      <section
        className="wa-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-modal-title"
        aria-busy={templatesLoading || loading}
      >
        {/* HEADER */}
        <header className="wa-modal-header">
          <div className="wa-modal-heading">
            <span className="wa-modal-eyebrow">
              COMUNICACIÓN CON PACIENTES
            </span>

            <h2 id="wa-modal-title">
              Enviar mensaje por WhatsApp
            </h2>

            <p>
              Selecciona una plantilla para contactar al paciente.
            </p>
          </div>

          <button
            type="button"
            className="wa-modal-close"
            onClick={onClose}
            disabled={loading}
            aria-label="Cerrar modal"
          >
            &times;
          </button>
        </header>

        {/* PATIENT */}
        <div className="wa-modal-patient">
          <div className="wa-modal-avatar">
            {patientName.charAt(0).toUpperCase()}
          </div>

          <div className="wa-modal-patient-info">
            <strong>{patientName}</strong>
            <span>
              {patient.phone || 'Sin teléfono registrado'}
            </span>
          </div>

          <span className="wa-modal-channel">
            WhatsApp
          </span>
        </div>

        {/* CONTENT */}
        <div className="wa-modal-content">
          {templatesLoading ? (
            <div className="wa-modal-loading">
              <LoadingScreen />
            </div>
          ) : (
            <>
              <div className="wa-modal-section-heading">
                <div>
                  <h3>Selecciona un mensaje</h3>
                  <p>
                    Elige la plantilla que deseas utilizar.
                  </p>
                </div>

                <span className="wa-modal-count">
                  {templates.length} disponibles
                </span>
              </div>

              {templates.length === 0 ? (
                <div className="wa-modal-empty">
                  <span className="wa-modal-empty-icon">
                    !
                  </span>

                  <strong>
                    No hay plantillas disponibles
                  </strong>

                  <p>
                    No existen plantillas activas para este seguimiento.
                  </p>
                </div>
              ) : (
                <div className="wa-template-list">
                  {templates.map((template) => {
                    const isSelected =
                      selectedId === template.id;

                    return (
                      <button
                        key={template.id}
                        type="button"
                        className={`wa-template-option ${
                          isSelected ? 'is-selected' : ''
                        }`}
                        onClick={() => setSelectedId(template.id)}
                        aria-pressed={isSelected}
                        disabled={loading}
                      >
                        <span className="wa-template-radio">
                          {isSelected && <span />}
                        </span>

                       <span className="wa-template-info">
                        <strong>{template.name}</strong>
                        </span>

                        {isSelected && (
                          <span className="wa-template-check">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* PREVIEW */}
              {selectedTemplate && preview && (
                <div className="wa-message-preview">
                    <div className="wa-preview-heading">
                    <span>VISTA PREVIA DEL MENSAJE</span>
                    <span>WhatsApp</span>
                    </div>

                    <div className="wa-preview-bubble">{preview.text}</div>

                    {preview.missing.length > 0 ? (
                    <p className="wa-preview-note wa-preview-note--warn">
                        Esta plantilla usa datos que no están disponibles para este
                        seguimiento ({preview.missing.join(', ')}). Elige otra o el
                        mensaje no se podrá generar.
                    </p>
                    ) : (
                    <p className="wa-preview-note">
                        Así verá el mensaje el paciente.
                    </p>
                    )}
                </div>
                )}
            </>
          )}
        </div>

        {/* FOOTER */}
        <footer className="wa-modal-footer">
          <button
            type="button"
            className="wa-modal-cancel"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="wa-modal-send"
            onClick={handleSend}
            disabled={
              !selectedId ||
              loading ||
              templatesLoading ||
              templates.length === 0
            }
          >
            {loading ? (
              'Preparando WhatsApp...'
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12.04 2C6.52 2 2.02 6.5 2.02 12.02c0 1.77.46 3.49 1.34 5.02L2 22l5.1-1.34a10 10 0 0 0 4.94 1.26h.01c5.52 0 10.02-4.5 10.02-10.02A10 10 0 0 0 12.04 2Zm0 18.23h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.03.8.81-2.95-.2-.31a8.2 8.2 0 1 1 6.91 3.79Zm4.5-6.14c-.25-.13-1.48-.73-1.71-.81-.23-.08-.4-.13-.57.13-.17.25-.65.81-.8.97-.15.17-.3.19-.55.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.52.12-.11.25-.3.38-.44.12-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.57-1.37-.78-1.87-.2-.49-.41-.42-.57-.43h-.49c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.12.17 1.77 2.7 4.29 3.79.6.26 1.07.42 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.48-.61 1.69-1.2.21-.59.21-1.1.15-1.2-.07-.1-.23-.17-.48-.3Z" />
                </svg>

                Abrir WhatsApp
              </>
            )}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
