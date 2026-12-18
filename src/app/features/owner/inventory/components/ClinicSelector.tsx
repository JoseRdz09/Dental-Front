
import { useAuth } from "../../../auth/hooks/useAuth";
import { ChevronDown, Building2 } from "lucide-react";
import "../css/ClinicSelector.css"

export function ClinicSelector() {
  const {
    activeClinic,
    clinics,
    setActiveClinic,
  } = useAuth();

  if (!clinics || clinics.length <= 1) return null;

  return (
    <div className="clinic-selector">
      <Building2 size={18} />

      <select
        value={activeClinic?.id ?? ""}
        onChange={(e) => {
          const clinic = clinics.find(
            (c) => String(c.id) === e.target.value
          );

          if (clinic) {
            setActiveClinic(clinic.id);
          }
        }}
      >
        {clinics.map((clinic) => (
          <option key={clinic.id} value={clinic.id}>
            {clinic.name}
          </option>
        ))}
      </select>

      <ChevronDown size={16} />
    </div>
  );
}
