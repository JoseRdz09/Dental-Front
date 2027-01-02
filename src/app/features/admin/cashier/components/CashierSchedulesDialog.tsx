import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CalendarClock, Clock3, Pencil, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import AppToaster from "../../../../../assets/shared/components/AppToaster";
import { useSaveCashierSchedule } from "../hooks/useCashierMutations";
import { cashierError } from "../services/cashierApi";
import type { CashierShiftSchedule } from "../types/cashier";

interface Props {
  clinicId: number;
  clinicName: string;
  schedules: CashierShiftSchedule[];
  onClose: () => void;
}

type ScheduleFields = Omit<CashierShiftSchedule, "id">;

const emptySchedule: ScheduleFields = { name: "", starts_at: "", ends_at: "", is_active: true };

export default function CashierSchedulesDialog({ clinicId, clinicName, schedules, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const toasterId = useId();
  const { isPending: saving, mutateAsync } = useSaveCashierSchedule(clinicId);
  const [editingId, setEditingId] = useState<number>();
  const [values, setValues] = useState<ScheduleFields>(emptySchedule);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      toast.removeAll(toasterId);
    };
  }, [toasterId]);

  function edit(schedule?: CashierShiftSchedule) {
    nameInput.current?.focus();
    setEditingId(schedule?.id);
    setValues(schedule
      ? { name: schedule.name, starts_at: schedule.starts_at, ends_at: schedule.ends_at, is_active: schedule.is_active }
      : emptySchedule);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    try {
      await mutateAsync({ values: { ...values, name: values.name.trim() }, scheduleId: editingId });
      edit();
      toast.success("Horario guardado.", { toasterId });
    } catch (cause) {
      toast.error(cashierError(cause, "No se pudo guardar el horario."), { toasterId });
    }
  }

  return (
    <dialog ref={dialog} className="cashier-dialog cashier-schedules-dialog" aria-labelledby="cashier-schedules-title" onCancel={(event) => {
      event.preventDefault();
      if (!saving) onClose();
    }}>
      <header className="cashier-schedules-header">
        <span className="cashier-schedule-icon"><CalendarClock size={22} aria-hidden="true" /></span>
        <div className="cashier-schedule-info">
          <h2 id="cashier-schedules-title">Horarios de caja</h2>
          <p className="cashier-muted">{clinicName}</p>
        </div>
        <button type="button" className="cashier-icon-button" aria-label="Cerrar horarios de caja" disabled={saving} onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="cashier-schedules-content">
        {schedules.length > 0 && (
          <ul className="cashier-schedules-list" aria-label="Horarios configurados">
            {schedules.map((schedule) => (
              <li key={schedule.id} data-editing={editingId === schedule.id}>
                <div className="cashier-schedule-info">
                  <strong>{schedule.name}</strong>
                  <p className="cashier-schedule-hours cashier-muted"><Clock3 size={14} aria-hidden="true" /> {schedule.starts_at} – {schedule.ends_at}</p>
                  <span className="cashier-schedule-status" data-active={schedule.is_active}>{schedule.is_active ? "Activo" : "Inactivo"}</span>
                </div>
                <button type="button" className="cashier-icon-button" disabled={saving} onClick={() => edit(schedule)} aria-label={"Editar " + schedule.name}>
                  <Pencil size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form className="cashier-schedule-form" onSubmit={(event) => void save(event)}>
          <h3>{editingId === undefined ? "Agregar horario" : "Editar horario"}</h3>
          <fieldset disabled={saving}>
            <label>Nombre del turno
              <input ref={nameInput} placeholder="Ej. Matutino" value={values.name} maxLength={80} onChange={(event) => setValues({ ...values, name: event.target.value })} required />
            </label>
            <div className="cashier-reconciliation-fields">
              <label>Hora de inicio
                <input type="time" value={values.starts_at} onChange={(event) => setValues({ ...values, starts_at: event.target.value })} required />
              </label>
              <label>Hora de fin
                <input type="time" value={values.ends_at} onChange={(event) => setValues({ ...values, ends_at: event.target.value })} required />
              </label>
            </div>
            <p className="cashier-muted">Hora local de la clínica. Puedes abrir antes del inicio del turno y hasta antes de que termine.</p>
            <label className="cashier-schedule-toggle">
              <span className="cashier-schedule-info">
                <strong>Horario activo</strong>
                <span className="cashier-muted" id="cashier-schedule-active-help">Disponible para nuevas aperturas de caja.</span>
              </span>
              <input type="checkbox" role="switch" aria-label="Horario activo" aria-describedby="cashier-schedule-active-help"
                checked={values.is_active} onChange={(event) => setValues({ ...values, is_active: event.target.checked })} />
            </label>
          </fieldset>
          <footer className="cashier-actions">
            {editingId !== undefined && (
              <button type="button" className="cashier-icon-button" disabled={saving} onClick={() => edit()}>
                <Plus size={16} aria-hidden="true" /> Nuevo horario
              </button>
            )}
            <button className="cashier-primary" type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar horario"}</button>
          </footer>
        </form>
      </div>
      <AppToaster toasterId={toasterId} />
    </dialog>
  );
}
