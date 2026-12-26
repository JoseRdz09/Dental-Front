import type { TrendPoint } from "../types/financeTypes";
import { money, monthShort } from "../utils/financeUtils";

export default function FinanceTrend({ trend }: { trend: TrendPoint[] }) {
  const trendMax = Math.max(1, ...trend.flatMap((month) => [month.income, month.expenses]));

  return (
    <section className="fin-panel fin-trend-panel">
      <div className="fin-panel__head">
        <h2 className="fin-panel__title">Últimos 6 meses</h2>
        <span className="fin-legend">
          <span><i className="fin-dot fin-dot--income" />Ingresos</span>
          <span><i className="fin-dot fin-dot--expense" />Gastos</span>
        </span>
      </div>
      <div className="fin-trend">
        {trend.map((m) => (
          <div key={m.month} className="fin-trend__col">
            <div className="fin-trend__bars">
              <div
                className="fin-trend__bar fin-trend__bar--income"
                style={{ height: `${(m.income / trendMax) * 100}%` }}
                title={`Ingresos ${money(m.income)}`}
              />
              <div
                className="fin-trend__bar fin-trend__bar--expense"
                style={{ height: `${(m.expenses / trendMax) * 100}%` }}
                title={`Gastos ${money(m.expenses)}`}
              />
            </div>
            <span className="fin-trend__label">{monthShort(m.month)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
