import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { isAxiosError } from "axios";
import { Clock3, Wallet, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import AppToaster from "../../../../../assets/shared/components/AppToaster";
import { useCashierOperation } from "../hooks/useCashierMutations";
import { cashierError } from "../services/cashierApi";
import type { CashierAuthorizer, CashierRegister } from "../types/cashier";
import { formatCash, parseCash } from "../utils/cashierMoney";

export type CashierAction = "open" | "close" | "correct";

interface Props {
  clinicId: number;
  date: string;
  action: CashierAction;
  register: CashierRegister;
  authorizers: CashierAuthorizer[];
  lateClose?: boolean;
  onClose: () => void;
}

const titles = { open: "Activación de caja", close: "Cierre de caja", correct: "Ajuste de conciliación" };
const submitLabels = { open: "Activar caja", close: "Confirmar cierre", correct: "Guardar ajuste" };
const successMessages = { open: "Caja activada.", close: "Cierre de caja registrado.", correct: "Ajuste de conciliación guardado." };

function amountInput(cents: number | null | undefined) {
  return cents == null ? "" : (cents / 100).toFixed(2);
}

function CashierAmountInput({ value, onChange, required }: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <span className="cashier-amount-input">
      <span aria-hidden="true">$</span>
      <input inputMode="decimal" placeholder="0.00" autoComplete="off" value={value}
        onChange={(event) => onChange(event.target.value)} required={required} />
    </span>
  );
}

export default function CashierOperationDialog({ clinicId, date, action, register, authorizers, lateClose, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const toasterId = useId();
  const { isPending: pending, mutateAsync, reset } = useCashierOperation(clinicId);
  const { cut, shift, totals } = register;
  const isOpening = action === "open";
  const [opening, setOpening] = useState("0");
  const activeSchedules = register.opening_schedules;
  const [scheduleId, setScheduleId] = useState(activeSchedules.length === 1 ? String(activeSchedules[0].id) : "");
  const [counted, setCounted] = useState(amountInput(cut?.counted_cents));
  const [card, setCard] = useState(amountInput(cut?.declared_card_cents));
  const [transfer, setTransfer] = useState(amountInput(cut?.declared_transfer_cents));
  const [reason, setReason] = useState("");
  const [confirmedCount, setConfirmedCount] = useState(false);
  const [authorizer, setAuthorizer] = useState(String(authorizers.find(({ id }) => id === shift?.authorized_by_id)?.id
    ?? (authorizers.length === 1 ? authorizers[0].id : "")));
  const [pin, setPin] = useState("");
  const [stale, setStale] = useState(false);
  const openingCents = isOpening ? parseCash(opening) : shift?.opening_cents ?? parseCash(opening);
  const countedCents = parseCash(counted);
  const cardCents = parseCash(card);
  const transferCents = parseCash(transfer);
  const expected = cut?.expected_cents ?? (openingCents === null ? null : openingCents + totals.cash_cents);
  const confirmCount = expected !== null && countedCents !== null && countedCents !== cut?.counted_cents
    && countedCents > expected && totals.total_cents > totals.cash_cents;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      toast.removeAll(toasterId);
    };
  }, [toasterId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || stale) return;

    try {
      const authorization = { authorizer_id: Number(authorizer), pin };
      if (isOpening) {
        if (!scheduleId) {
          toast.error("Selecciona un horario disponible para abrir la caja.", { toasterId });
          return;
        }
        if (openingCents === null) {
          toast.error("Ingresa un fondo de apertura válido.", { toasterId });
          return;
        }
        await mutateAsync({
          action: "open",
          payload: {
            ...authorization, operator_id: register.operator_id, business_date: date, opening_cents: openingCents,
            schedule_id: Number(scheduleId),
          },
        });
      } else {
        if (countedCents === null || (card.trim() && cardCents === null) || (transfer.trim() && transferCents === null)) {
          toast.error("Ingresa importes válidos con hasta dos decimales.", { toasterId });
          return;
        }
        const count = { ...authorization, counted_cents: countedCents, confirm_physical_count: confirmedCount };
        if (action === "correct" && cut) {
          await mutateAsync({
            action: "correct",
            cutId: cut.id,
            payload: {
              ...count, correction_id: cut.correction?.id ?? null, reason: reason.trim(),
              declared_card_cents: cardCents ?? undefined, declared_transfer_cents: transferCents ?? undefined,
            },
          });
        } else if (register.revision && openingCents !== null && cardCents !== null && transferCents !== null) {
          await mutateAsync({
            action: "close",
            payload: {
              ...count, business_date: date, operator_id: register.operator_id, revision: register.revision, shift_id: shift?.id,
              late_close_reason: lateClose ? reason.trim() : undefined,
              opening_cents: openingCents, declared_card_cents: cardCents, declared_transfer_cents: transferCents,
            },
          });
        } else {
          toast.error("Completa los importes de la conciliación.", { toasterId });
          return;
        }
      }
      toast.success(successMessages[action]);
      onClose();
    } catch (cause) {
      toast.error(cashierError(cause, "No se pudo registrar la operación."), { toasterId });
      if (isAxiosError(cause) && cause.response?.status === 409) {
        setStale(true);
      }
    } finally {
      setPin("");
      reset();
    }
  }

  return (
    <dialog ref={dialog} className={`cashier-dialog${isOpening ? " cashier-opening-dialog" : ""}`} aria-labelledby="cashier-close-title" onCancel={(event) => {
      event.preventDefault();
      if (!pending) onClose();
    }}>
      <form onSubmit={(event) => void submit(event)}>
        <header className="cashier-operation-heading">
          <span className="cashier-schedule-icon"><Wallet size={21} aria-hidden /></span>
          <div>
            <h2 id="cashier-close-title">{titles[action]}</h2>
            <p className="cashier-muted">{register.operator_name} · {new Date(date + "T00:00:00Z").toLocaleDateString("es-MX", { dateStyle: "medium", timeZone: "UTC" })} · Turno {register.shift_number + (isOpening && cut ? 1 : 0)}</p>
            {!isOpening && shift?.schedule && <p className="cashier-muted">{shift.schedule.name} · {shift.schedule.starts_at}–{shift.schedule.ends_at}</p>}
          </div>
        </header>
        {stale && <p className="cashier-notice" role="alert">La caja cambió. Vuelve al resumen y revisa los importes antes de continuar.</p>}
        <fieldset disabled={pending || stale}>
          {isOpening && activeSchedules.length > 0 && (
            <fieldset className="cashier-schedule-picker">
              <legend>Horario del turno</legend>
              <div className="cashier-schedule-options">
                {activeSchedules.map((schedule) => (
                  <label className="cashier-schedule-option" key={schedule.id}>
                    <span className="cashier-schedule-icon"><Clock3 size={18} aria-hidden="true" /></span>
                    <span className="cashier-schedule-info">
                      <strong>{schedule.name}</strong>
                      <span className="cashier-muted">{schedule.starts_at} – {schedule.ends_at}</span>
                    </span>
                    <input type="radio" name="cashier-schedule" value={schedule.id} required
                      checked={scheduleId === String(schedule.id)} onChange={(event) => setScheduleId(event.target.value)} />
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {(isOpening || (!cut && !shift)) && <label>Fondo de apertura
            <CashierAmountInput value={opening} onChange={(value) => { setOpening(value); setConfirmedCount(false); }} required />
          </label>}
          {!isOpening && (
            <>
              {shift && <p className="cashier-muted">Fondo de apertura · {formatCash(shift.opening_cents)}</p>}
              <div className="cashier-reconciliation-fields">
                <label>Arqueo de efectivo
                  <CashierAmountInput value={counted} onChange={(value) => { setCounted(value); setConfirmedCount(false); }} required />
                  <span className="cashier-muted">Efectivo esperado · {expected === null ? "—" : formatCash(expected)}</span>
                </label>
                <label>Importe reportado por terminal
                  <CashierAmountInput value={card} onChange={setCard} required={action === "close"} />
                  <span className="cashier-muted">Tarjetas registradas · {formatCash(totals.card_cents)}</span>
                </label>
                <label>Transferencias verificadas
                  <CashierAmountInput value={transfer} onChange={setTransfer} required={action === "close"} />
                  <span className="cashier-muted">Transferencias registradas · {formatCash(totals.transfer_cents)}</span>
                </label>
              </div>
              {action === "close" && <p className="cashier-muted">Declara 0 en los medios de pago sin operaciones.</p>}
              {confirmCount && (
                <label className="cashier-count-confirm cashier-notice">
                  <input type="checkbox" required checked={confirmedCount} onChange={(event) => setConfirmedCount(event.target.checked)} />
                  Confirmo que el excedente corresponde al arqueo de efectivo.
                </label>
              )}
            </>
          )}
          {action === "correct" && <label>Motivo del ajuste
            <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={400} required />
          </label>}
          {action === "close" && lateClose && <label>Motivo del cierre pendiente
            <input value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={400} required />
          </label>}
          {!isOpening && (
            <dl className="cashier-details cashier-differences" aria-live="polite">
              <Difference label="Efectivo" actual={countedCents} expected={expected} />
              <Difference label="Terminal" actual={cardCents} expected={totals.card_cents} />
              <Difference label="Transferencias" actual={transferCents} expected={totals.transfer_cents} />
            </dl>
          )}
          <h3 className="cashier-authorization"><ShieldCheck size={18} aria-hidden />Autorización</h3>
          <div className="cashier-credentials">
            <label>Responsable de autorización
              <select required value={authorizer} onChange={(event) => setAuthorizer(event.target.value)}>
                <option value="" disabled>Selecciona una persona</option>
                {authorizers.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
              </select>
            </label>
            <label>PIN de autorización
              <input type="password" placeholder="6 dígitos" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} title="6 dígitos" autoComplete="off"
                required value={pin} onChange={(event) => setPin(event.target.value)} />
            </label>
          </div>
        </fieldset>
        <footer className="cashier-actions">
          <button type="button" disabled={pending} onClick={onClose}>{stale ? "Volver al resumen" : "Cancelar"}</button>
          <button type="submit" className="cashier-primary" disabled={pending || stale}>
            {pending ? "Guardando…" : submitLabels[action]}
          </button>
        </footer>
      </form>
      <AppToaster toasterId={toasterId} />
    </dialog>
  );
}

function Difference({ label, actual, expected }: { label: string; actual: number | null; expected: number | null }) {
  const delta = actual === null || expected === null ? null : actual - expected;
  return (
    <div>
      <dt>{label}</dt>
      <dd data-mismatch={!!delta}>
        {delta === null ? "—" : delta === 0 ? "Coincide" : (delta > 0 ? "Sobra " : "Falta ") + formatCash(Math.abs(delta))}
      </dd>
    </div>
  );
}
