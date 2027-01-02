import { useState, type ReactNode } from "react";
import { CalendarClock, CalendarDays, FileText, RefreshCw, ChevronLeft, ChevronRight, ChevronDown, Search, Building2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../../auth/hooks/useAuth";
import CashierOverview from "../components/CashierOverview";
import CashierBreakdown from "../components/CashierBreakdown";
import CashierOperationDialog from "../components/CashierOperationDialog";
import CashierDetailsDialog from "../components/CashierDetailsDialog";
import CashierSchedulesDialog from "../components/CashierSchedulesDialog";
import type { CashierAction } from "../components/CashierOperationDialog";
import { useCashier } from "../hooks/useCashier";
import { cashierError } from "../services/cashierApi";
import type { CashierRegister } from "../types/cashier";
import { formatCash } from "../utils/cashierMoney";
import "../css/CashierPage.css";

export default function CashierPage() {
  const { activeClinic, availableClinics, isOwner, setActiveClinic } = useAuth();
  const clinics = availableClinics.filter((clinic) => !clinic.plan_suspended && !clinic.admin_suspended);
  const selected = isOwner ? clinics.find(({ id }) => id === activeClinic?.id) ?? clinics[0] : activeClinic;

  return (
    <section className="cashier-page cashier-workspace" aria-labelledby="cashier-title">
      <header className="cashier-heading">
        <h1 id="cashier-title">Corte de caja</h1>
        {selected && (
          <span className="cashier-clinic-badge">
            <Building2 size={16} aria-hidden />
            <span>{selected.name}</span>
          </span>
        )}
      </header>
      {selected ? (
        <CashierDay key={selected.id + "-" + isOwner} clinicId={selected.id} clinicName={selected.name} isOwner={isOwner}>
          {isOwner && clinics.length > 1 && (
            <select className="cashier-clinic-picker" aria-label="Cambiar clínica" value={selected.id}
              onChange={(event) => setActiveClinic(Number(event.target.value))}>
              {clinics.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
            </select>
          )}
        </CashierDay>
      ) : <p className="cashier-muted">Selecciona una clínica activa para consultar sus cortes.</p>}
    </section>
  );
}

function CashierDay({ clinicId, clinicName, isOwner, children }: {
  clinicId: number; clinicName: string; isOwner: boolean; children: ReactNode;
}) {
  const [date, setDate] = useState("");
  const [showSchedules, setShowSchedules] = useState(false);
  const [operation, setOperation] = useState<{ action: CashierAction; date: string; register: CashierRegister } | null>(null);
  const [details, setDetails] = useState<{ date: string; register: CashierRegister } | null>(null);
  const query = useCashier(clinicId, isOwner ? date : "");
  const expired = !isOwner && query.data && Date.now() >= query.dataUpdatedAt + query.data.next_day_in_ms;
  const summary = expired ? undefined : query.data;
  const canOperate = !query.isError && !query.isFetching && (summary?.authorizers.length ?? 0) > 0;
  const businessDate = summary?.business_date;

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const historical = businessDate !== summary?.today;
  const registers = summary?.registers.filter(register =>
    (filter === "all" || registerState(register, historical) === filter)
    && register.operator_name.toLocaleLowerCase("es").includes(search.trim().toLocaleLowerCase("es"))
  );

  function changeDate(value: string) {
    setSearch("");
    setFilter("all");
    setDate(value === summary?.today ? "" : value);
  }

  function moveDay(offset: number) {
    if (!businessDate) return;
    const day = new Date(businessDate + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() + offset);
    changeDate(day.toISOString().slice(0, 10));
  }

  async function refresh() {
    const result = await query.refetch({ cancelRefetch: false });
    if (result.isError) {
      toast.error(cashierError(result.error, "No se pudo actualizar el corte de caja."));
      return;
    }
    toast.success("Corte de caja actualizado.");
  }

  return (
    <>
      <div className="cashier-toolbar cashier-page-toolbar">
        {children}
        {isOwner ? (
          <div className="cashier-calendar">
            <button type="button" aria-label="Día anterior" disabled={!businessDate} onClick={() => moveDay(-1)}><ChevronLeft size={17} /></button>
            <label className="cashier-date-field">
            <input type="date" aria-label="Fecha de operación" value={date || businessDate || ""} max={summary?.today}
              onChange={(event) => changeDate(event.target.value)} />
            </label>
            <button type="button" aria-label="Día siguiente" disabled={!businessDate || !historical} onClick={() => moveDay(1)}><ChevronRight size={17} /></button>
          </div>
        ) : (
          <div className="cashier-date-field">
            <span>Fecha de operación</span>
            <div className="cashier-date-value">
              <CalendarDays size={16} aria-hidden="true" />
              {businessDate ? <time dateTime={businessDate}>
                {new Date(`${businessDate}T00:00:00Z`).toLocaleDateString("es-MX", { dateStyle: "long", timeZone: "UTC" })}
              </time> : "—"}
            </div>
          </div>
        )}
        <div className="cashier-toolbar-actions">
          {isOwner && date && (
            <button type="button" className="cashier-icon-button" onClick={() => changeDate("")}>
              <CalendarDays size={16} aria-hidden="true" /> Ir a hoy
            </button>
          )}
          <button type="button" className="cashier-icon-button" disabled={query.isFetching} aria-busy={query.isFetching}
            onClick={() => void refresh()}>
            <RefreshCw size={16} aria-hidden="true" /> Actualizar
          </button>
          {isOwner && summary && (
            <button type="button" className="cashier-icon-button" onClick={() => setShowSchedules(true)}>
              <CalendarClock size={16} aria-hidden="true" /> Configurar turnos
            </button>
          )}
        </div>
      </div>
      {(query.isPending || expired && !query.isError) && <p className="cashier-empty" role="status">Cargando cajas…</p>}
      {query.isError && <p className="cashier-error" role="alert">{cashierError(query.error, "No se pudo consultar el corte de caja.")}</p>}
      {summary && (
        <>
          {summary.business_date === summary.today && !summary.shift_schedules.some(({ is_active }) => is_active) && (
            <p className="cashier-notice" role="status">El propietario debe configurar un horario activo antes de abrir caja.</p>
          )}
          {summary.business_date === summary.today && !isOwner && !summary.overdue_shifts.length
            && summary.shift_schedules.some(({ is_active }) => is_active)
            && !summary.registers.some(({ can_open, shift, cut }) => can_open || (shift && !cut)) && (
              <p className="cashier-notice" role="status">
                {summary.registers.some(({ daily_limit_reached }) => daily_limit_reached)
                  ? "Ya completaste los dos turnos del día. Puedes volver a abrir el siguiente día operativo."
                  : "No quedan horarios disponibles para hoy."}
              </p>
            )}
          {summary.day_status.pending_movements && summary.day_status.open_shifts === 0 && (
            <p className="cashier-notice" role="status">Hay movimientos pendientes de corte.</p>
          )}
          {summary.overdue_shifts.length > 0 && (
            <section className="cashier-notice cashier-overdue" aria-label="Cierres pendientes">
              <h2>Cierres pendientes de fechas anteriores</h2>
              {isOwner ? (
                <ul>
                  {summary.overdue_shifts.map((shift) => (
                    <li key={shift.id}>
                      <span>{shift.operator_name} · {shift.schedule?.name ?? "Turno de caja"} · {shift.business_date}</span>
                      {businessDate === shift.business_date ? <span className="cashier-muted">Fecha seleccionada</span> : (
                        <button type="button" className="cashier-icon-button" onClick={() => changeDate(shift.business_date)}>Consultar turno</button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : <p>El propietario debe conciliar el turno de {summary.overdue_shifts[0].business_date} antes de que puedas volver a operar.</p>}
            </section>
          )}
          {!summary.registers.length && !summary.unassigned_totals && (
            <p className="cashier-empty">No hay cajas para la fecha seleccionada.</p>
          )}
          {summary.authorizers.length === 0 && summary.registers.length > 0 && (
            <p className="cashier-notice" role="status">Para autorizar operaciones de caja, Super Admin debe configurar un PIN para esta clínica.</p>
          )}
          <CashierOverview summary={summary} isOwner={isOwner} />
          <div className="cashier-list-heading">
            <h2>Cajas por turno <span>{registers?.length}</span></h2>
            {isOwner && (summary.registers.length > 1 || search || filter !== "all") && (
              <div className="cashier-filters">
                <label><Search size={16} aria-hidden />
                  <input type="search" placeholder="Buscar responsable" aria-label="Buscar responsable" value={search} onChange={event => setSearch(event.target.value)} />
                </label>
                <select aria-label="Estado de caja" value={filter} onChange={event => setFilter(event.target.value)}>
                  <option value="all">Todos los estados</option>
                  {historical ? <option value="overdue">Cierre pendiente</option> : <>
                    <option value="open">En turno</option>
                    <option value="idle">Sin abrir</option>
                  </>}
                  <option value="closed">Cerrada</option>
                </select>
              </div>
            )}
          </div>
          {summary.registers.length > 0 && !registers?.length && (
            <div className="cashier-empty" role="status">Sin resultados para estos filtros.
              <button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Limpiar filtros</button>
            </div>
          )}
          <div className="cashier-grid">
            {registers?.map((register) => (
              <RegisterCard key={register.cut ? "cut-" + register.cut.id : "operator-" + register.operator_id} register={register} canOperate={canOperate}
                canCorrect={isOwner} historical={summary.business_date !== summary.today}
                onDetails={() => setDetails({ date: summary.business_date, register })}
                onEdit={(action) => setOperation({ action, date: summary.business_date, register })} />
            ))}
            {summary.unassigned_totals && (
              <article className="cashier-card">
                <h2>Cobros sin responsable</h2>
                <p className="cashier-muted">Estos cobros históricos no tienen un usuario asociado.</p>
                <div className="cashier-payment-methods"><CashierBreakdown totals={summary.unassigned_totals} /></div>
              </article>
            )}
          </div>
          {operation && operation.date === summary.business_date && (
            <CashierOperationDialog clinicId={clinicId} date={operation.date} register={operation.register} action={operation.action}
              authorizers={summary.authorizers}
              lateClose={operation.action === "close" && !!operation.register.shift && operation.date < summary.today}
              onClose={() => setOperation(null)} />
          )}
          {details && details.date === summary.business_date && (
            <CashierDetailsDialog clinicId={clinicId} clinicName={clinicName} date={details.date} timezone={summary.timezone}
              register={details.register} onClose={() => setDetails(null)} />
          )}
          {showSchedules && isOwner && (
            <CashierSchedulesDialog clinicId={clinicId} clinicName={clinicName} schedules={summary.shift_schedules}
              onClose={() => setShowSchedules(false)} />
          )}
        </>
      )}
    </>
  );
}

function registerState(register: CashierRegister, historical: boolean) {
  if (register.cut) return "closed";
  if (historical) return "overdue";
  return register.shift ? "open" : "idle";
}

function RegisterCard({ register, canOperate, canCorrect, historical, onEdit, onDetails }: {
  register: CashierRegister; canOperate: boolean; canCorrect: boolean; historical: boolean;
  onEdit: (action: CashierAction) => void; onDetails: () => void;
}) {
  const { cut, totals, shift } = register;
  const state = registerState(register, historical);
  const statusLabel = { closed: "Cerrada", overdue: "Cierre pendiente", open: "En turno", idle: register.can_open ? "Lista para abrir" : "Sin abrir" }[state];
  const countMatchesTotal = cut && cut.counted_cents > cut.expected_cents && totals.total_cents > totals.cash_cents
    && (cut.counted_cents === totals.total_cents || cut.counted_cents === cut.opening_cents + totals.total_cents);
  return (
    <article className="cashier-card" data-state={state}>
      <header className="cashier-card-heading">
        <span className="cashier-avatar" aria-hidden>{register.operator_name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span>
        <div className="cashier-register-title">
          <h2>{register.operator_name}</h2>
          <p className="cashier-muted">Turno {register.shift_number}
            {shift?.schedule && <> · {shift.schedule.name} · {shift.schedule.starts_at}–{shift.schedule.ends_at}</>}
          </p>
        </div>
        <span className="cashier-state" data-state={state}>{statusLabel}</span>
      </header>
      <div className="cashier-card-total">
        <div><span>Total cobrado</span><strong>{formatCash(totals.total_cents)}</strong></div>
        <span>{totals.payment_count} {totals.payment_count === 1 ? "cobro" : "cobros"}</span>
      </div>
      <details className="cashier-record">
        <summary><ChevronDown size={16} aria-hidden />{cut ? "Conciliación y responsables" : "Detalle del turno"}
          {cut && [cut.difference_cents, cut.card_difference_cents, cut.transfer_difference_cents].some(Boolean) &&
            <span className="cashier-state">Con diferencias</span>}
        </summary>
        <div className="cashier-payment-methods"><CashierBreakdown totals={totals} /></div>
        {shift && (
          <dl className="cashier-details cashier-audit">
            <div><dt>Fondo de apertura</dt><dd>{formatCash(shift.opening_cents)}</dd></div>
            <div><dt>Registró y asignó el turno</dt><dd>{shift.opened_by_name}</dd></div>
            <div><dt>Autorizó la apertura</dt><dd>{shift.authorized_by_name}</dd></div>
            <div><dt>Fecha y hora de apertura</dt><dd>{new Date(shift.opened_at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short", timeZone: shift.timezone })}</dd></div>
          </dl>
        )}
        {cut ? (
          <>
            <dl className="cashier-details">
              {!shift && <div><dt>Fondo de apertura</dt><dd>{formatCash(cut.opening_cents)}</dd></div>}
              <div><dt>Efectivo esperado</dt><dd>{formatCash(cut.expected_cents)}</dd></div>
              <div><dt>Arqueo de efectivo</dt><dd>{formatCash(cut.counted_cents)}</dd></div>
              <div><dt>Diferencia de efectivo</dt><dd>{formatCash(cut.difference_cents)}</dd></div>
              <div><dt>Importe reportado por terminal</dt><dd>{cut.declared_card_cents === null ? "Sin conciliar" : formatCash(cut.declared_card_cents)}</dd></div>
              <div><dt>Diferencia de terminal</dt><dd>{cut.card_difference_cents === null ? "—" : formatCash(cut.card_difference_cents)}</dd></div>
              <div><dt>Transferencias verificadas</dt><dd>{cut.declared_transfer_cents === null ? "Sin conciliar" : formatCash(cut.declared_transfer_cents)}</dd></div>
              <div><dt>Diferencia de transferencias</dt><dd>{cut.transfer_difference_cents === null ? "—" : formatCash(cut.transfer_difference_cents)}</dd></div>
            </dl>
            {countMatchesTotal && <p className="cashier-notice">El arqueo coincide con el total que incluye otros medios de pago. Verifica el importe registrado.</p>}
            <dl className="cashier-details cashier-audit">
              <div><dt>Registró el cierre</dt><dd>{cut.closed_by_name}</dd></div>
              <div><dt>Autorizó el cierre</dt><dd>{cut.authorized_by_name}</dd></div>
              <div><dt>Hora del cierre</dt><dd>{new Date(cut.closed_at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short", timeZone: cut.timezone })}</dd></div>
              {cut.late_close_reason && <div><dt>Motivo del cierre fuera de fecha</dt><dd>{cut.late_close_reason}</dd></div>}
            </dl>
            {cut.correction && (
              <dl className="cashier-details cashier-audit">
                <div><dt>Arqueo original</dt><dd>{formatCash(cut.correction.original_counted_cents)}</dd></div>
                <div><dt>Registró el ajuste</dt><dd>{cut.correction.corrected_by_name}</dd></div>
                <div><dt>Autorizó la corrección</dt><dd>{cut.correction.authorized_by_name}</dd></div>
                <div><dt>Motivo</dt><dd>{cut.correction.reason}</dd></div>
                <div><dt>Fecha de corrección</dt><dd>{new Date(cut.correction.corrected_at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short", timeZone: cut.timezone })}</dd></div>
              </dl>
            )}
          </>
        ) : null}
      </details>
      <footer className="cashier-card-actions">
        {(cut || totals.payment_count > 0) && <button type="button" className="cashier-icon-button" onClick={onDetails}>
          <FileText size={16} aria-hidden="true" /> Ver desglose
        </button>}
        {cut && canCorrect && <button type="button" className="cashier-icon-button" disabled={!canOperate}
          onClick={() => onEdit("correct")}>Ajustar conciliación</button>}
        {!cut && (shift || historical) ? (
          <button type="button" className="cashier-primary" disabled={!canOperate} onClick={() => onEdit("close")}>
            {historical && shift ? "Cerrar turno pendiente" : "Cerrar caja"}
          </button>
        ) : register.can_open && (
          <button type="button" className="cashier-primary" disabled={!canOperate} onClick={() => onEdit("open")}>Activar caja</button>
        )}
      </footer>
    </article>
  );
}
