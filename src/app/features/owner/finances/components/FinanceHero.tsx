import type { Summary } from "../types/financeTypes";
import { money } from "../utils/financeUtils";

export default function FinanceHero({ summary }: { summary: Summary }) {
  const total = summary.income + summary.expenses;
  const flow = total > 0
    ? { income: (summary.income / total) * 100, expense: (summary.expenses / total) * 100 }
    : { income: 0, expense: 0 };

  return (
    <section className="fin-hero" aria-label="Resultado del mes">
      <div>
        <p className="fin-hero__label">Resultado neto del mes</p>
        <p className="fin-hero__value">{money(summary.net)}</p>
        <span className={`fin-pill ${summary.net < 0 ? "fin-pill--neg" : "fin-pill--pos"}`}>
          {summary.margin === null ? "Sin ingresos este mes" : `Margen de ${summary.margin}%`}
        </span>
      </div>

      <div className="fin-hero__flow">
        <div className="fin-flow__bar" role="img" aria-label="Proporción de ingresos y gastos">
          <span className="fin-flow__seg fin-flow__seg--income" style={{ width: `${flow.income}%` }} />
          <span className="fin-flow__seg fin-flow__seg--expense" style={{ width: `${flow.expense}%` }} />
        </div>
        <dl className="fin-flow__legend">
          <div>
            <dt><i className="fin-dot fin-dot--income" />Ingresos</dt>
            <dd>{money(summary.income)}</dd>
          </div>
          <div>
            <dt><i className="fin-dot fin-dot--expense" />Gastos</dt>
            <dd>{money(summary.expenses)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
