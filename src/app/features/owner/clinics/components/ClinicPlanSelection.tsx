import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { api } from "../../../../../lib/axios";
import { usePlanAccess } from "../../../plan-access/hooks/usePlanAccess";

export function ClinicPlanSelection({ organizationId }: { organizationId: number }) {
  const access = usePlanAccess();
  const [clinicId, setClinicId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const choices = access.data?.clinic_selection?.options ?? [];
  const selected = choices.find((clinic) => String(clinic.id) === clinicId && !clinic.admin_suspended);
  const selection = useMutation({
    mutationFn: (id: number) => api.put(`/api/organizations/${organizationId}/retained-clinic`, { clinic_id: id }),
    onSuccess: async () => {
      toast.success("Clínica elegida.");
      await access.refetch();
    },
    onError: (error) => {
      if (isAxiosError(error) && [403, 409, 422].includes(error.response?.status ?? 0)) {
        void access.refetch();
      }
    },
  });

  if (choices.length === 0) return null;

  const error = isAxiosError(selection.error) ? selection.error.response?.data : null;
  const canSave = Boolean(selected && confirmed && !selection.isPending);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected && canSave) selection.mutate(selected.id);
  }

  return (
    <form className="clinic-plan-selection" onSubmit={submit} aria-labelledby="clinic-plan-selection-title">
      <div>
        <h3 id="clinic-plan-selection-title">Clínica que conservará el acceso</h3>
        <p>Elige qué clínica usará el cupo del plan. La elección es definitiva.</p>
      </div>
      <label htmlFor="clinic-plan-choice">Clínica</label>
      <select id="clinic-plan-choice" value={selected ? clinicId : ""} required disabled={selection.isPending}
        onChange={(event) => { setClinicId(event.target.value); setConfirmed(false); selection.reset(); }}>
        <option value="">Selecciona una clínica</option>
        {choices.map((clinic) => (
          <option key={clinic.id} value={clinic.id} disabled={clinic.admin_suspended}>
            {clinic.name}{clinic.admin_suspended ? " (suspendida por administración)" : ""}
          </option>
        ))}
      </select>
      <label className="clinic-plan-selection__confirm">
        <input type="checkbox" required checked={confirmed} disabled={!selected || selection.isPending}
          onChange={(event) => setConfirmed(event.target.checked)} />
        Confirmo que la elección es definitiva.
      </label>
      {selection.isError && <p role="alert">{error?.errors?.clinic_id?.[0] ?? error?.message ?? "No se pudo guardar la elección. Inténtalo de nuevo."}</p>}
      <button type="submit" className="clinic-create-button" disabled={!canSave}>
        {selection.isPending ? "Guardando…" : "Confirmar clínica"}
      </button>
    </form>
  );
}
