import type { CashierTotals } from "../types/cashier";
import { formatCash } from "../utils/cashierMoney";

export default function CashierBreakdown({ totals }: { totals: CashierTotals }) {
  return (
    <dl className="cashier-details">
      <div><dt>Efectivo</dt><dd>{formatCash(totals.cash_cents)}</dd></div>
      <div><dt>Tarjeta</dt><dd>{formatCash(totals.card_cents)}</dd></div>
      <div><dt>Transferencia</dt><dd>{formatCash(totals.transfer_cents)}</dd></div>
      {totals.other_cents !== 0 && <div><dt>Otros medios</dt><dd>{formatCash(totals.other_cents)}</dd></div>}
      {totals.cancelled_cents !== 0 && <div><dt>Cancelaciones</dt><dd>{formatCash(totals.cancelled_cents)}</dd></div>}
    </dl>
  );
}
