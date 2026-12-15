import PatientDebtNotice from "../../payment/components/PatientDebtNotice";
import LoadingScreenMin from "../../../../../assets/shared/components/LoadingScreenMin";
import type { AppointmentFormValues } from "../types/appointmentForm";
import type { ApiAppointmentOptions } from "../services/appointmentService";
import { usePatientPicker } from "../hooks/usePatientPicker";
import { formatCurrency } from "../utils/appointmentForm";
import SectionHeading from "./SectionHeading";

interface Props {
  clinicId: number;
  initialPatientName: string;
  patientId: AppointmentFormValues["patientId"];
  dentistUserId: AppointmentFormValues["dentistUserId"];
  dentists: ApiAppointmentOptions["dentists"];
  patientLocked: boolean;
  saving: boolean;
  locked: boolean;
  excludeAppointmentId?: number;
  onChange: (changes: Partial<AppointmentFormValues>) => void;
  onCollectDebt?: (patient: { id: number; name: string }) => void;
}

export default function PatientSection({
  clinicId,
  initialPatientName,
  patientId,
  dentistUserId,
  dentists,
  patientLocked,
  saving,
  locked,
  excludeAppointmentId,
  onChange,
  onCollectDebt,
}: Props) {
  const picker = usePatientPicker(clinicId, initialPatientName, patientLocked);

  return (
    <section className="appt-section">
      <SectionHeading
        number="01"
        title="Información del paciente"
        description={
          patientLocked
            ? "El paciente no se puede cambiar una vez creada la cita."
            : "Selecciona al paciente y al responsable."
        }
      />

      <div className="appt-field">
        <label htmlFor="appt-patient">Paciente</label>

        <div
          className="patient-search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              picker.setOpen(false);
            }
          }}
        >
          <input
            id="appt-patient"
            className="patient-search__input"
            type="text"
            value={picker.search}
            onChange={(e) => {
              picker.setSearch(e.target.value);
              picker.setOpen(true);
              onChange({ patientId: null });
            }}
            onFocus={() => picker.search.trim() && picker.setOpen(true)}
            placeholder="Buscar paciente..."
            autoComplete="off"
            disabled={saving || patientLocked}
            readOnly={patientLocked}
          />

          {picker.showResults && (
            // preventDefault evita que el blur cierre la lista antes del clic.
            <div
              className="patient-search-results"
              onMouseDown={(e) => e.preventDefault()}
            >
              {picker.loading ? (
                <LoadingScreenMin variant="section" />
              ) : picker.error ? (
                <div className="patient-search-results__empty">
                  No se pudieron cargar los pacientes.
                </div>
              ) : picker.patients.length === 0 ? (
                <div className="patient-search-results__empty">
                  No se encontraron pacientes.
                </div>
              ) : (
                picker.patients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      onChange({ patientId: Number(p.id) });
                      picker.setSearch(
                        `${p.first_name} ${p.last_name}`.trim(),
                      );
                      picker.setOpen(false);
                    }}
                  >
                    {p.first_name} {p.last_name}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {patientId !== null && (
        <div className="appt-debt-area">
          <PatientDebtNotice
            clinicId={clinicId}
            patientId={patientId}
            excludeAppointmentId={excludeAppointmentId}
            onCollect={() =>
              onCollectDebt?.({ id: patientId, name: picker.search.trim() })
            }
            formatCurrency={formatCurrency}
            disabled={saving || !onCollectDebt}
          />
        </div>
      )}

      <label className="appt-field">
        <span>Dentista</span>
        <select
          value={dentistUserId ?? ""}
          onChange={(e) =>
            onChange({
              dentistUserId: e.target.value ? Number(e.target.value) : null,
            })
          }
          disabled={locked}
        >
          <option value="">Sin asignar</option>
          {dentists.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}