import { useState } from "react";
import toast from "react-hot-toast";
import CashierOperationDialog from "./CashierOperationDialog";
import { useCashier } from "../hooks/useCashier";
import { cashierError } from "../services/cashierApi";
import type { CashierAuthorizer, CashierRegister } from "../types/cashier";
import "../css/CashierPage.css";

interface Props {
  clinicId: number;
  operatorId: number;
  shiftActive: boolean | undefined;
  shiftOverdue: boolean | undefined;
  canOpen: boolean | undefined;
  dailyLimitReached: boolean | undefined;
  refreshStatus: () => Promise<unknown>;
}

interface ShiftOpening {
  date: string;
  register: CashierRegister;
  authorizers: CashierAuthorizer[];
}

export default function ClinicCashierStatus({ clinicId, operatorId, shiftActive, shiftOverdue, canOpen, dailyLimitReached, refreshStatus }: Props) {
  const [opening, setOpening] = useState<ShiftOpening | null>(null);
  const query = useCashier(clinicId, "", false);

  if (shiftActive !== false && !shiftOverdue && !opening) return null;

  async function startOpening() {
    const result = await query.refetch();
    if (result.isError || !result.data) {
      toast.error(cashierError(result.error, "No se pudo consultar la caja."));
      return;
    }
    const summary = result.data;
    const register = summary.registers.find(({ operator_id, can_open }) => operator_id === operatorId && can_open);
    if (!register) {
      toast.error(summary.overdue_shifts.length
        ? "Pide al propietario que concilie el turno de una fecha anterior."
        : "No hay un horario disponible para abrir caja en esta clínica.");
      await refreshStatus();
      return;
    }
    if (!summary.authorizers.length) {
      toast.error("Super Admin debe configurar un PIN para esta clínica.");
      return;
    }
    setOpening({ date: summary.business_date, register, authorizers: summary.authorizers });
  }

  return (
    <section className="cashier-page clinic-cashier-status" aria-labelledby="clinic-cashier-title">
      <div className="cashier-toolbar">
        <div className="clinic-cashier-status__info">
          <h2 id="clinic-cashier-title">Caja del turno</h2>
          <p className="cashier-state" role="status">
            {shiftOverdue ? "Cierre anterior pendiente" : canOpen ? "Apertura disponible" : "Apertura no disponible"}
          </p>
          {!shiftOverdue && canOpen && <p className="cashier-muted">Activa la caja para agendar, modificar citas o cobrar.</p>}
          {shiftOverdue && <p className="cashier-muted">El propietario debe conciliar el turno pendiente.</p>}
          {!shiftOverdue && !canOpen && (
            <p className="cashier-muted">{dailyLimitReached
              ? "Ya completaste los dos turnos del día. La próxima apertura estará disponible a partir de las 12:00 a. m."
              : "No quedan horarios disponibles para hoy."}</p>
          )}
        </div>
        <div className="cashier-actions">
          {shiftActive === false && canOpen && !shiftOverdue && (
            <button type="button" className="cashier-primary" disabled={query.isFetching || opening !== null}
              onClick={() => void startOpening()}>
              {query.isFetching ? "Consultando caja…" : "Activar caja"}
            </button>
          )}
        </div>
      </div>
      {opening && (
        <CashierOperationDialog clinicId={clinicId} date={opening.date} register={opening.register} action="open"
          authorizers={opening.authorizers} onClose={() => setOpening(null)} />
      )}
    </section>
  );
}
