
import usePrescriptions from "../hooks/usePrescriptions";

import PrescriptionForm from "../components/PrescriptionForm";
import PrescriptionPreview from "../components/PrescriptionPreview";

import type { PrescriptionDraft } from "../types/prescriptionsTypes";

import "../css/Prescriptions.css";

export default function Prescriptions() {
  const data = usePrescriptions();

  const view: PrescriptionDraft = data.saved || {
    ...data.doctor,
    ...data.form,
  };

  return (
    <div className="rx admin-theme">
      <PrescriptionForm data={data} />

      <div className="rx-print">
        <PrescriptionPreview
          clinic={data.clinic}
          patient={data.patient}
          saved={data.saved}
          view={view}
        />
      </div>
    </div>
);
}
