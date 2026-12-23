
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { updateOrganization } from "../services/organizationService";
import SubscriptionSection from "./SubscriptionSection";

import "../css/OrganizationSection.css";

interface OrganizationSectionProps {
  organizationId: number;
  organizationName: string;
  isVisible: boolean;
}

export default function OrganizationSection({
  organizationId,
  organizationName,
  isVisible,
}: OrganizationSectionProps) {
  const [name, setName] = useState(organizationName);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(organizationName);
  }, [organizationName]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      toast.error("El nombre de la organización es obligatorio.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("_method", "PUT");
      formData.append("name", name.trim());

      const response = await updateOrganization(organizationId, formData);

      setName(response.organization.name);

      toast.success(response.message);
    } catch (error) {
      console.error("Error al actualizar organización:", error);
      toast.error("No fue posible actualizar la organización.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="organization-settings-grid">

      {/* CARD: ORGANIZACIÓN */}
      <article className="settings-card organization-card">

        <div className="settings-card__heading">
          <div className="settings-card__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M3 21h18M5 21V7l7-4 7 4v14" />
              <path d="M9 21v-6h6v6M9 9h.01M15 9h.01" />
            </svg>
          </div>

          <div>
            <h2>Datos de la organización</h2>
          </div>
        </div>

        <form className="organization-form" onSubmit={handleSubmit}>

          <div className="organization-form__field">
            <label htmlFor="organization-name">
              Nombre de la organización
            </label>

            <input
              id="organization-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nombre de tu organización"
              maxLength={150}
              required
              disabled={saving}
            />

            <small>
              Este nombre identifica a tu organización dentro de la plataforma.
            </small>
          </div>

          <div className="organization-form__footer">
            <button
              type="submit"
              disabled={saving || !name.trim() || name.trim() === organizationName}
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>

        </form>
      </article>

      <SubscriptionSection organizationId={organizationId} isVisible={isVisible} />

    </div>
  );
}
