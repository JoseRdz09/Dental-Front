import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, Pencil } from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../../auth/hooks/useAuth";
import { subscriptionSettingsKeys } from "../queries/subscriptionSettingsQuery";
import { updateOrganization } from "../services/organizationService";
import SubscriptionSection from "./SubscriptionSection";
import "../css/OrganizationSection.css";

interface OrganizationSectionProps {
  organizationId: number;
  organizationName: string;
  isVisible: boolean;
}

export default function OrganizationSection({ organizationId, organizationName, isVisible }: OrganizationSectionProps) {
  const queryClient = useQueryClient();
  const { updateOrganizationName } = useAuth();
  const editButton = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const name = draft?.trim();
  const changed = !!name && name !== organizationName;

  function closeEditor() {
    setDraft(null);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !changed || !name) return;

    setSaving(true);
    const toastId = toast.loading("Guardando cambios…");
    try {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("name", name);
      const response = await updateOrganization(organizationId, formData);
      updateOrganizationName(organizationId, response.organization.name);
      void queryClient.invalidateQueries({ queryKey: subscriptionSettingsKeys.organization(organizationId), exact: true });
      closeEditor();
      toast.success(response.message, { id: toastId });
    } catch {
      toast.error("No fue posible actualizar la organización.", { id: toastId });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="organization-settings-grid">
      <article className="settings-card organization-card">
        <span className="organization-card__icon" aria-hidden="true"><Building2 size={25} /></span>
        {draft === null ? (
          <>
            <div className="organization-card__identity">
              <span>Nombre de la organización</span>
              <h2>{organizationName}</h2>
            </div>
            <button ref={editButton} type="button" className="organization-card__edit" onClick={() => setDraft(organizationName)}>
              <Pencil size={15} aria-hidden="true" /> Editar nombre
            </button>
          </>
        ) : (
          <form className="organization-form" onSubmit={handleSubmit}
            onKeyDown={(event) => { if (event.key === "Escape" && !saving) closeEditor(); }}>
            <label className="settings-field">
              Nombre de la organización
              <input autoFocus type="text" value={draft} onChange={(event) => setDraft(event.target.value)}
                placeholder="Nombre de tu organización" maxLength={150} required disabled={saving} />
            </label>
            <div className="organization-form__buttons">
              <button type="button" className="organization-card__edit" onClick={closeEditor} disabled={saving}>Cancelar</button>
              <button className="settings-button" type="submit" disabled={saving || !changed}>
                <Check size={16} aria-hidden="true" /> {saving ? "Guardando…" : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}
      </article>

      <SubscriptionSection organizationId={organizationId} isVisible={isVisible} />
    </div>
  );
}
