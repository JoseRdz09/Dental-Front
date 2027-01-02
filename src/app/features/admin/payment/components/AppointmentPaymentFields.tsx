import { Banknote, CreditCard, Landmark } from "lucide-react";
import type { PaymentFormValues } from "../../appointments/types/appointmentForm";
import "../css/AppointmentPaymentFields.css";

const METHODS = [
  { value: "cash", label: "Efectivo", Icon: Banknote },
  { value: "card", label: "Tarjeta", Icon: CreditCard },
  { value: "transfer", label: "Transferencia", Icon: Landmark },
] as const;

export const toCents = (v: string | number) => Math.round(Number(v) * 100);

// No redondear silenciosamente importes capturados con fracciones de centavo.
export function paymentCents(amount: string) {
  if (amount === "") return 0;
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount)) return NaN;
  const cents = toCents(amount);
  return Number.isSafeInteger(cents) && Number(amount) === cents / 100 ? cents : NaN;
}

interface Props {
  pendingCents: number;
  value: PaymentFormValues;
  onChange: (changes: Partial<PaymentFormValues>) => void;
  formatCurrency: (n: number) => string;
  disabled?: boolean;
  showPreview?: boolean;
}

export default function AppointmentPaymentFields({
  pendingCents, value, onChange, formatCurrency, disabled, showPreview = true,
}: Props) {
  const paying = paymentCents(value.amount);
  const invalid = !Number.isFinite(paying) || paying < 0 || paying > pendingCents;
  const remaining = pendingCents - paying;

  const amountError = !Number.isFinite(paying)
    ? "Escribe el importe sin separadores de miles y con hasta dos decimales."
    : invalid ? `Ingresa un importe entre $0.00 y ${formatCurrency(pendingCents / 100)}.` : undefined;

  return (
    <div className="appt-payment">
      <div className="receipt-amount">
        <label className="appt-field">
          <span>Monto recibido (MXN)</span>
          <input
            type="text" inputMode="decimal" autoComplete="off"
            value={value.amount} placeholder="0.00" disabled={disabled}
            aria-invalid={invalid}
            onChange={event => onChange({ amount: event.target.value.replace(",", ".") })}
          />
        </label>
        <button type="button" className="appt-btn appt-btn--secondary"
          disabled={disabled || pendingCents === 0}
          onClick={() => onChange({ amount: (pendingCents / 100).toFixed(2) })}>
          Usar saldo total
        </button>
      </div>
      <fieldset className="receipt-methods" disabled={disabled}>
        <legend>Método de pago</legend>
        {METHODS.map(({ value: method, label, Icon }) => (
          <label key={method}>
            <input type="radio" name="payment-method" value={method}
              checked={value.method === method}
              onChange={() => onChange({ method })} />
            <Icon size={18} aria-hidden="true" />{label}
          </label>
        ))}
      </fieldset>
      {value.method !== "cash" && (
        <label className="appt-field">
          <span>Referencia (opcional)</span>
          <input type="text" maxLength={255} value={value.reference} disabled={disabled}
            placeholder="Folio o últimos 4 dígitos"
            onChange={event => onChange({ reference: event.target.value })} />
        </label>
      )}
      {(invalid || (showPreview && !disabled)) && <p role="status" className={`receipt-feedback ${invalid ? "is-error" : remaining === 0 ? "is-paid" : ""}`}>
        {amountError ?? (remaining === 0 ? "Con este pago el saldo quedará liquidado."
          : paying > 0 ? `Pago parcial · Quedarán pendientes ${formatCurrency(remaining / 100)}.`
          : "Ingresa el importe recibido o usa el saldo total.")}
      </p>}
    </div>
  );
}
