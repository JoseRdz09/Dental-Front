
import { useState } from "react";
import usePrescriptions from "../hooks/usePrescriptions";

import PrescriptionForm from "../components/PrescriptionForm";
import PrescriptionPreview from "../components/PrescriptionPreview";
import PrescriptionPreviewPane from "./PrescriptionPreviewPane";

import type { PrescriptionDraft } from "../types/prescriptionsTypes";

import "../css/Prescriptions.css";

export default function Prescriptions() {
  const data = usePrescriptions();
  const [panel, setPanel] = useState<"form" | "preview">("form");

  const view: PrescriptionDraft = data.saved || {
    ...data.doctor,
    ...data.form,
  };

  return (
    <div className="rx admin-theme" data-panel={panel}>
      <nav className="rx-view-switch" aria-label="Vista de recetas">
        <button type="button" aria-pressed={panel === "form"} onClick={() => setPanel("form")}>Captura</button>
        <button type="button" aria-pressed={panel === "preview"} onClick={() => setPanel("preview")}>Vista previa</button>
      </nav>
      <PrescriptionForm data={data} />

      <PrescriptionPreviewPane>
        <PrescriptionPreview
          clinic={data.clinic}
          patient={data.patient}
          saved={data.saved}
          view={view}
        />
      </PrescriptionPreviewPane>
    </div>
);
}
