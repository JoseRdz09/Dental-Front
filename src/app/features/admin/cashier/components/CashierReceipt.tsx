import type { CashierPaymentBreakdown, CashierReceiptPayment, CashierRegister } from "../types/cashier";
import { formatCash } from "../utils/cashierMoney";
import CashierBreakdown from "./CashierBreakdown";

const paymentMethods: Record<string, string> = { cash: "Efectivo", card: "Tarjeta", transfer: "Transferencia" };
const conceptTypes: Record<string, string> = { treatment: "Tratamiento", product: "Producto", extra: "Cargo adicional" };
const quantity = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 });

function localTime(at: string, timeZone: string) {
  return new Date(at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short", timeZone });
}

function amount(value: number | null) {
  return value === null ? "Sin conciliar" : formatCash(value);
}

interface Props {
  clinicName: string;
  date: string;
  timezone: string;
  register: CashierRegister;
  breakdown: CashierPaymentBreakdown;
}

export default function CashierReceipt({ clinicName, date, timezone, register, breakdown }: Props) {
  const { cut, shift, totals } = register;
  const timeZone = cut?.timezone ?? timezone;
  const dateLabel = new Date(date + "T00:00:00Z").toLocaleDateString("es-MX", { dateStyle: "long", timeZone: "UTC" });

  return (
    <article className="cashier-receipt">
      <header className="cashier-receipt__heading">
        <p>{clinicName}</p>
        <h1>{cut ? "Corte de caja" : "Cobros del turno"}</h1>
        <p>{dateLabel} · Turno {register.shift_number}{cut && " · Folio " + cut.id}</p>
        {shift?.schedule && <p>{shift.schedule.name} · {shift.schedule.starts_at}–{shift.schedule.ends_at}</p>}
        <p>{register.operator_name}</p>
      </header>
      <section>
        <h2>Resumen de caja</h2>
        <CashierBreakdown totals={totals} />
        <dl className="cashier-details">
          <div className="cashier-receipt__total"><dt>Total cobrado</dt><dd>{formatCash(totals.total_cents)}</dd></div>
          {cut && (
            <>
              <div><dt>Fondo de apertura</dt><dd>{formatCash(cut.opening_cents)}</dd></div>
              <div><dt>Efectivo esperado</dt><dd>{formatCash(cut.expected_cents)}</dd></div>
              <div><dt>Arqueo de efectivo</dt><dd>{formatCash(cut.counted_cents)}</dd></div>
              <div><dt>Diferencia de efectivo</dt><dd>{formatCash(cut.difference_cents)}</dd></div>
              <div><dt>Terminal reportada</dt><dd>{amount(cut.declared_card_cents)}</dd></div>
              {cut.card_difference_cents !== null && <div><dt>Diferencia de terminal</dt><dd>{formatCash(cut.card_difference_cents)}</dd></div>}
              <div><dt>Transferencias verificadas</dt><dd>{amount(cut.declared_transfer_cents)}</dd></div>
              {cut.transfer_difference_cents !== null && <div><dt>Diferencia de transferencias</dt><dd>{formatCash(cut.transfer_difference_cents)}</dd></div>}
            </>
          )}
        </dl>
      </section>
      <section className="cashier-receipt__concepts">
        <h2>Conceptos asociados a cobros de cita</h2>
        {breakdown.concepts.length ? (
          <>
            <p className="cashier-receipt__note">Las cantidades corresponden a los conceptos registrados en las citas con cobro directo.</p>
            <table>
              <thead><tr><th scope="col">Concepto</th><th scope="col">Cantidad</th></tr></thead>
              <tbody>
                {breakdown.concepts.map((concept) => (
                  <tr key={concept.type + ":" + concept.description}>
                    <td>{concept.description} <small className="cashier-receipt__concept-type">· {conceptTypes[concept.type] ?? "Concepto"}</small></td>
                    <td>{quantity.format(concept.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : <p className="cashier-receipt__note">Sin conceptos asociados a cobros directos.</p>}
      </section>
      <PaymentSection title="Pagos de cita" payments={breakdown.appointment_payments} timezone={timeZone} />
      <PaymentSection title="Abonos a adeudos" payments={breakdown.debt_payments} timezone={timeZone} />
      {breakdown.source === "historical" && (
        <p className="cashier-receipt__note">Corte histórico. El desglose se obtuvo de los cobros y conceptos disponibles actualmente.</p>
      )}
      {(shift || cut) && (
        <section>
          <h2>Responsables del turno</h2>
          <dl className="cashier-details">
            {shift && (
              <>
                <div><dt>Apertura</dt><dd>{localTime(shift.opened_at, shift.timezone)}</dd></div>
                <div><dt>Registró la apertura</dt><dd>{shift.opened_by_name}</dd></div>
                <div><dt>Autorizó la apertura</dt><dd>{shift.authorized_by_name}</dd></div>
              </>
            )}
            {cut && (
              <>
                <div><dt>Cierre</dt><dd>{localTime(cut.closed_at, timeZone)}</dd></div>
                <div><dt>Registró el cierre</dt><dd>{cut.closed_by_name}</dd></div>
                <div><dt>Autorizó el cierre</dt><dd>{cut.authorized_by_name}</dd></div>
                {cut.late_close_reason && <div><dt>Motivo del cierre fuera de fecha</dt><dd>{cut.late_close_reason}</dd></div>}
                {cut.correction && (
                  <>
                    <div><dt>Registró el ajuste</dt><dd>{cut.correction.corrected_by_name}</dd></div>
                    <div><dt>Autorizó el ajuste</dt><dd>{cut.correction.authorized_by_name}</dd></div>
                    <div><dt>Motivo del ajuste</dt><dd>{cut.correction.reason}</dd></div>
                  </>
                )}
              </>
            )}
          </dl>
        </section>
      )}
    </article>
  );
}

function PaymentSection({ title, payments, timezone }: { title: string; payments: CashierReceiptPayment[]; timezone: string }) {
  return (
    <section>
      <h2>{title}</h2>
      {payments.length === 0 ? <p className="cashier-receipt__note">Sin movimientos.</p> : (
        <>
          <dl className="cashier-details">
            <div><dt>{payments.length} {payments.length === 1 ? "operación" : "operaciones"}</dt>
              <dd>{formatCash(payments.reduce((sum, payment) => sum + payment.amount_cents, 0))}</dd></div>
          </dl>
          <ul className="cashier-receipt__payments">
            {payments.map((payment) => (
              <li key={payment.id}>
                <div className="cashier-receipt__amount">
                  <strong>{paymentMethods[payment.method] ?? "Otro medio"} · Folio {payment.id}</strong>
                  <strong>{formatCash(payment.amount_cents)}</strong>
                </div>
                <small>{localTime(payment.paid_at, timezone)}</small>
                <ul className="cashier-receipt__applications">
                  {payment.applications.map((application) => (
                    <li key={application.id}>
                      <div className="cashier-receipt__amount">
                        <span>{application.title}{application.appointment_at && " · " + localTime(application.appointment_at, timezone)}</span>
                        <span>{formatCash(application.amount_cents)}</span>
                      </div>
                      {application.concepts.length > 0 && <small>
                        {application.concepts.map((concept) => quantity.format(concept.quantity) + " × " + concept.description).join(", ")}
                      </small>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
