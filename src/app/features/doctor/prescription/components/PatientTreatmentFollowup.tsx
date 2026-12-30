import { useState, type FormEvent } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, ClipboardCheck, Pencil, Plus } from "lucide-react";
import LoadingScreenMin from "../../../../../assets/shared/components/LoadingScreenMin";
import { useTreatmentFollowup } from "../hooks/useTreatmentFollowup";
import type { NextTreatmentDraft } from "../types/treatmentFollowupTypes";
import { getPrescriptionError } from "../utils/prescriptionsUtils";

export default function PatientTreatmentFollowup({ patientId }: { patientId: number }) {
  const { followup, savePlan, page, setPage } = useTreatmentFollowup(patientId);
  const [draft, setDraft] = useState<NextTreatmentDraft | null>(null);
  const [saved, setSaved] = useState(false);
  const { data } = followup;

  if (followup.isPending) {
    return (
      <div className="clinical-record__body">
        <LoadingScreenMin variant="section" label="Cargando tratamientos…" />
      </div>
    );
  }

  if (followup.isError || !data) {
    return (
      <div className="clinical-record__body">
        <p role="alert">No se pudo cargar el seguimiento.</p>
        <button className="clinical-record__button" type="button" onClick={() => void followup.refetch()}>Reintentar</button>
        {page > 1 && (
          <button className="clinical-record__button" type="button" onClick={() => setPage(page - 1)}>Página anterior</button>
        )}
      </div>
    );
  }

  const plan = data.next_treatment;
  const treatments = data.available_treatments;
  const formatDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: data.timezone });
  const plannedDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeZone: "UTC" });

  function editPlan() {
    savePlan.reset();
    setSaved(false);
    setDraft({
      treatment_id: null,
      planned_date: plan?.planned_date ?? null,
      notes: plan?.notes ?? null,
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || (!draft.treatment_id && !plan) || savePlan.isPending) return;

    savePlan.mutate({ ...draft, notes: draft.notes?.trim() || null }, {
      onSuccess: () => {
        setDraft(null);
        setSaved(true);
      },
    });
  }

  return (
    <div className="clinical-record__body">
      <section className="clinical-record__plan">
        <div className="clinical-record__section-heading">
          <span className="clinical-record__icon"><CalendarDays size={20} aria-hidden="true" /></span>
          <h3>Próximo tratamiento</h3>
          {data.can_edit && !draft && (
            <button className="clinical-record__button clinical-record__button--primary" type="button" onClick={editPlan}>
              {plan ? <Pencil size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
              {plan ? "Editar" : "Registrar"}
            </button>
          )}
        </div>
        {draft && data.can_edit ? (
          <form className="clinical-record__form" onSubmit={submit}>
            <label>
              Tratamiento
              <select required={!plan} value={draft.treatment_id ?? ""} disabled={savePlan.isPending || treatments.length === 0}
                onChange={(event) => setDraft({ ...draft, treatment_id: Number(event.target.value) || null })}>
                <option value="">{plan ? `Mantener: ${plan.treatment}` : "Selecciona un tratamiento"}</option>
                {treatments.map((treatment) => <option key={treatment.id} value={treatment.id}>{treatment.name}</option>)}
              </select>
            </label>
            {treatments.length === 0 && <p className="clinical-record__hint">La clínica no tiene tratamientos activos en el catálogo.</p>}
            <label>
              Fecha prevista por el doctor (opcional)
              <input type="date" min="0001-01-01" max="9999-12-31" value={draft.planned_date ?? ""} disabled={savePlan.isPending}
                onChange={(event) => setDraft({ ...draft, planned_date: event.target.value || null })} />
              <small className="clinical-record__hint">La fecha de la cita agendada por recepción puede ser distinta.</small>
            </label>
            <label>
              Indicaciones o notas (opcional)
              <textarea rows={3} maxLength={2000} value={draft.notes ?? ""} disabled={savePlan.isPending}
                onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
            </label>
            {savePlan.isError && <p className="clinical-record__error" role="alert">{getPrescriptionError(savePlan.error)}</p>}
            <div className="clinical-record__form-actions">
              <button className="clinical-record__button" type="button" disabled={savePlan.isPending} onClick={() => setDraft(null)}>Cancelar</button>
              <button className="clinical-record__button clinical-record__button--primary" type="submit"
                disabled={(!draft.treatment_id && !plan) || savePlan.isPending}>
                {savePlan.isPending ? "Guardando…" : "Guardar tratamiento"}
              </button>
            </div>
          </form>
        ) : plan ? (
          <div className="clinical-record__plan-details">
            <strong>{plan.treatment}</strong>
            {plan.planned_date ? (
              <>
                <span>Fecha prevista por el doctor</span>
                <time dateTime={plan.planned_date}>{plannedDate.format(new Date(`${plan.planned_date}T00:00:00Z`))}</time>
                <span>La fecha de la cita agendada por recepción puede ser distinta.</span>
              </>
            ) : <span>El doctor aún no ha indicado una fecha prevista.</span>}
            {plan.notes && <p>{plan.notes}</p>}
            {plan.doctor && <span>Última actualización por {plan.doctor}</span>}
          </div>
        ) : <p className="clinical-record__empty">Aún no hay un próximo tratamiento registrado.</p>}
        {!data.can_edit && <p className="clinical-record__empty">Paciente inactivo. Seguimiento de solo lectura.</p>}
        {saved && <p className="clinical-record__saved" role="status"><Check size={16} aria-hidden="true" /> Tratamiento guardado</p>}
      </section>

      <section className="clinical-record__history">
        <div className="clinical-record__section-heading">
          <span className="clinical-record__icon"><ClipboardCheck size={20} aria-hidden="true" /></span>
          <h3>Tratamientos realizados</h3>
        </div>
        {followup.isPlaceholderData ? (
          <LoadingScreenMin variant="section" label="Cargando tratamientos…" />
        ) : data.completed.length === 0 ? (
          <p className="clinical-record__empty">
            {page === 1 ? "Aún no hay tratamientos realizados registrados." : "No hay tratamientos en esta página."}
          </p>
        ) : (
          <ul className="clinical-record__visits">
            {data.completed.map((visit) => (
              <li key={visit.id}>
                <div>
                  <time dateTime={visit.date}>{formatDate.format(new Date(visit.date))}</time>
                  {visit.doctor && <span>{visit.doctor}</span>}
                </div>
                <ul>{visit.treatments.map((treatment, index) => <li key={index}>{treatment}</li>)}</ul>
              </li>
            ))}
          </ul>
        )}
        {(page > 1 || data.has_more) && (
          <nav className="clinical-record__pagination" aria-label="Páginas de tratamientos">
            <button className="clinical-record__button" type="button" disabled={page === 1 || followup.isPlaceholderData} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={16} aria-hidden="true" /> Anterior
            </button>
            <span>Página {page}</span>
            <button className="clinical-record__button" type="button" disabled={!data.has_more || followup.isPlaceholderData} onClick={() => setPage(page + 1)}>
              Siguiente <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
