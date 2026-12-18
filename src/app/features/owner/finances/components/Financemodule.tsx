import { useMemo, useState } from "react";
import "../css/Financemodule.css";
import ExpensesTable from "./ExpensesTable";
import { CategoryManagerModal, ExpenseFormModal } from "./Modals";
import type { FormState } from "../types/financeTypes";
import { useFinance } from "../hooks/useFinance";
import { money, monthLabel, monthShort } from "../utils/financeUtils";
import Loading from "../../../../../assets/shared/components/LoadingScreen";

export default function FinanceModule() {
  const f = useFinance();
  const [form, setForm] = useState<FormState>(null);
  const [showCats, setShowCats] = useState(false);
  const { summary: s, filters } = f;

  // Valores derivados para el hero y la gráfica
  const flow = useMemo(() => {
    if (!s) return { income: 0, expense: 0 };
    const total = s.income + s.expenses;
    return total > 0
      ? { income: (s.income / total) * 100, expense: (s.expenses / total) * 100 }
      : { income: 0, expense: 0 };
  }, [s]);

  const trendMax = useMemo(
    () => Math.max(1, ...(s?.trend ?? []).flatMap((m) => [m.income, m.expenses])),
    [s]
  );

  // Carga inicial del módulo
  if (f.loading && !s) {
    return (
      <div className="fin">
        <div className="fin__container">
          <Loading />
        </div>
      </div>
    );
  }

  return (
    <div className="fin">
      <div className="fin__container">
        {/* ---------- Encabezado ---------- */}
        <header className="fin-header">
          <div className="fin-header__heading">
            <h1 className="fin-header__title">
              <span className="fin-header__title-primary">Gastos</span>{" "}
              <span className="fin-header__title-accent">y finanzas</span>
            </h1>

            <p className="fin-header__month">
              {monthLabel(filters.month)}
            </p>
          </div>

          <div className="fin-toolbar">
            <select
              className="fin-input"
              value={f.activeClinic?.id ?? ""}
              onChange={(e) => {
                const clinicId = Number(e.target.value);

                if (clinicId) {
                  f.setActiveClinic(clinicId);
                }
              }}
              aria-label="Clínica"
            >
              {f.clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="month"
              className="fin-input"
              value={filters.month}
              onChange={(e) => e.target.value && f.setFilter("month", e.target.value)}
              aria-label="Mes"
            />

            <button
              type="button"
              className="fin-btn fin-btn--ghost"
              onClick={() => setShowCats(true)}
            >
              Categorías
            </button>

            <button
              type="button"
              className="fin-btn fin-btn--primary"
              onClick={() => setForm({ expense: null })}
            >
              Agregar gasto
            </button>
          </div>
        </header>

        {f.error && <div className="fin-alert">{f.error}</div>}

        {s && (
          <>
            {/* ---------- Hero: ingresó / gasté / generando realmente ---------- */}
            <section className="fin-hero" aria-label="Resultado del mes">
              <div>
                <p className="fin-hero__label">¿Cuánto estoy generando realmente?</p>
                <p className="fin-hero__value">{money(s.net)}</p>
                <span className={`fin-pill ${s.net < 0 ? "fin-pill--neg" : "fin-pill--pos"}`}>
                  {s.margin === null ? "Sin ingresos este mes" : `Margen de ${s.margin}%`}
                </span>
              </div>

              <div className="fin-hero__flow">
                <div className="fin-flow__bar" role="img" aria-label="Proporción de ingresos y gastos">
                  <span className="fin-flow__seg fin-flow__seg--income" style={{ width: `${flow.income}%` }} />
                  <span className="fin-flow__seg fin-flow__seg--expense" style={{ width: `${flow.expense}%` }} />
                </div>
                <dl className="fin-flow__legend">
                  <div>
                    <dt><i className="fin-dot fin-dot--income" />¿Cuánto ingresó este mes?</dt>
                    <dd>{money(s.income)}</dd>
                  </div>
                  <div>
                    <dt><i className="fin-dot fin-dot--expense" />¿Cuánto gasté?</dt>
                    <dd>{money(s.expenses)}</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* ---------- Tarjetas de pregunta ---------- */}
            <section className="fin-tiles">
              <article className="fin-tile fin-tile--neutral">
                <p className="fin-tile__question">¿Cuánto dinero tengo disponible?</p>
                <p className="fin-tile__value">{money(s.cashBalance)}</p>
                <p className="fin-tile__hint">Cobrado menos pagado, en total</p>
              </article>

              <article className={`fin-tile fin-tile--${s.payable.overdueCount > 0 ? "warn" : "neutral"}`}>
                <p className="fin-tile__question">¿Cuánto debo pagar?</p>
                <p className="fin-tile__value">{money(s.payable.total)}</p>
                <p className="fin-tile__hint">
                  {s.payable.overdueCount > 0
                    ? `${money(s.payable.overdue)} vencido en ${s.payable.overdueCount} gasto(s)`
                    : `${s.payable.count} gasto(s) pendientes`}
                </p>
              </article>

              <article className="fin-tile fin-tile--neutral">
                <p className="fin-tile__question">¿Cuánto me deben los pacientes?</p>
                <p className="fin-tile__value">{money(s.receivable.total)}</p>
                <p className="fin-tile__hint">{s.receivable.count} pago(s) por cobrar</p>
              </article>
            </section>

            <div className="fin-panels">
              {/* ---------- ¿En qué gasto más? ---------- */}
              <section className="fin-panel">
                <h2 className="fin-panel__title">¿En qué estoy gastando más?</h2>
                {s.byCategory.length === 0 ? (
                  <p className="fin-empty">
                    Aún no hay gastos pagados este mes. Agrega uno para ver el desglose.
                  </p>
                ) : (
                  <ul className="fin-cats">
                    {s.byCategory.map((c) => (
                      <li key={c.id}>
                        <div className="fin-cats__head">
                          <span className="fin-cats__name">
                            <i className="fin-dot" style={{ background: c.color }} />
                            {c.name}
                          </span>
                          <span className="fin-cats__amount">
                            {money(c.total)} <small>{c.percent}%</small>
                          </span>
                        </div>
                        <div className="fin-cats__track">
                          <div className="fin-cats__fill" style={{ width: `${c.percent}%`, background: c.color }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* ---------- Tendencia 6 meses ---------- */}
              <section className="fin-panel">
                <div className="fin-panel__head">
                  <h2 className="fin-panel__title">Últimos 6 meses</h2>
                  <span className="fin-legend">
                    <span><i className="fin-dot fin-dot--income" />Ingresos</span>
                    <span><i className="fin-dot fin-dot--expense" />Gastos</span>
                  </span>
                </div>
                <div className="fin-trend">
                  {s.trend.map((m) => (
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
            </div>
          </>
        )}

        <ExpensesTable
          expenses={f.expenses}
          loading={f.loading}
          search={filters.search}
          status={filters.status}
          onSearch={(v) => f.setFilter("search", v)}
          onStatus={(v) => f.setFilter("status", v)}
          onPay={f.payExpense}
          onEdit={(x) => setForm({ expense: x })}
          onDelete={f.removeExpense}
        />

        {form && (
          <ExpenseFormModal
            categories={f.categories}
            clinics={f.clinics}
            initial={form.expense}
            onClose={() => setForm(null)}
            onSaved={() => {
              setForm(null);
              f.load();
            }}
          />
        )}
        {showCats && (
          <CategoryManagerModal
            categories={f.categories}
            onClose={() => setShowCats(false)}
            onChanged={f.loadCategories}
          />
        )}
      </div>
    </div>
  );
}
