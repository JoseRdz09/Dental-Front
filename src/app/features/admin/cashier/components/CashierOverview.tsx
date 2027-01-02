import { Banknote, CreditCard, Landmark, Wallet, CircleDollarSign } from "lucide-react";
import type { CashierSummary, CashierTotals } from "../types/cashier";
import { formatCash } from "../utils/cashierMoney";

export default function CashierOverview({ summary, isOwner }: { summary: CashierSummary; isOwner: boolean }) {
  const entries = summary.registers.map(({ totals }) => totals);
  if (summary.unassigned_totals) entries.push(summary.unassigned_totals);
  const sum = (field: keyof CashierTotals) =>
    entries.reduce((total, entry) => total + entry[field], 0);
  const payments = sum("payment_count");
  const methods = [
    { label: "Efectivo", amount: sum("cash_cents"), icon: Banknote, color: "#39d5b2" },
    { label: "Tarjeta", amount: sum("card_cents"), icon: CreditCard, color: "#62afff" },
    { label: "Transferencia", amount: sum("transfer_cents"), icon: Landmark, color: "#b4a1fe" },
    { label: "Otros medios", amount: sum("other_cents"), icon: CircleDollarSign, color: "#ffca73" },
  ].filter(({ amount }, index) => index < 3 || amount !== 0);

  return (
    <section className="cashier-overview" aria-label="Resumen de cobros">
      <div className="cashier-balance">
        <h2><Wallet size={18} aria-hidden />{isOwner ? "Total cobrado del día" : "Mis cobros del día"}</h2>
        <strong>{formatCash(sum("total_cents"))}</strong>
        <span>{payments} {payments === 1 ? "cobro" : "cobros"} · MXN</span>
      </div>
      <div className="cashier-distribution">
        <div aria-hidden="true">
          {methods.map(({ label, amount, color }) =>
            <span key={label} style={{ flexGrow: Math.max(0, amount), background: color }} />)}
        </div>
        <dl>
          {methods.map(({ label, amount, icon: Icon, color }) => (
            <div key={label}>
              <dt><Icon size={17} color={color} aria-hidden />{label}</dt>
              <dd>{formatCash(amount)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
