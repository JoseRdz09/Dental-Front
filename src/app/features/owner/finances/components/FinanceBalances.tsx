import type { Summary } from "../types/financeTypes";
import { money } from "../utils/financeUtils";

export default function FinanceBalances({ summary }: { summary: Summary }) {
  return (
    <section className="fin-tiles">
      <article className="fin-tile fin-tile--neutral">
        <p className="fin-tile__question">Disponible</p>
        <p className="fin-tile__value">{money(summary.cashBalance)}</p>
        <p className="fin-tile__hint">Cobrado menos pagado, en total</p>
      </article>

      <article className={`fin-tile fin-tile--${summary.payable.overdueCount > 0 ? "warn" : "neutral"}`}>
        <p className="fin-tile__question">Por pagar</p>
        <p className="fin-tile__value">{money(summary.payable.total)}</p>
        <p className="fin-tile__hint">
          {summary.payable.overdueCount > 0
            ? `${money(summary.payable.overdue)} vencido en ${summary.payable.overdueCount} gasto(s)`
            : `${summary.payable.count} gasto(s) pendientes`}
        </p>
      </article>

      <article className="fin-tile fin-tile--neutral">
        <p className="fin-tile__question">Por cobrar</p>
        <p className="fin-tile__value">{money(summary.receivable.total)}</p>
        <p className="fin-tile__hint">{summary.receivable.count} pago(s) por cobrar</p>
      </article>
    </section>
  );
}
