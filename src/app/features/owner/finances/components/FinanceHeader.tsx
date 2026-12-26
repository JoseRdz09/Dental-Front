import type { Clinic } from "../../../../../types/auth";
import { monthLabel } from "../utils/financeUtils";

type Props = {
  clinics: Clinic[];
  activeClinicId?: number;
  month: string;
  onClinicChange: (clinicId: number) => void;
  onMonthChange: (month: string) => void;
  onManageCategories: () => void;
  onAddExpense: () => void;
};

export default function FinanceHeader({
  clinics, activeClinicId, month, onClinicChange, onMonthChange,
  onManageCategories, onAddExpense,
}: Props) {
  return (
    <header className="fin-header">
      <div className="fin-header__heading">
        <h1 className="fin-header__title">
          <span className="fin-header__title-primary">Gastos</span>{" "}
          <span className="fin-header__title-accent">y finanzas</span>
        </h1>

        <p className="fin-header__month">
          {monthLabel(month)}
        </p>
      </div>

      <div className="fin-toolbar">
        <select
          className="fin-input"
          value={activeClinicId ?? ""}
          onChange={(e) => {
            const clinicId = Number(e.target.value);

            if (clinicId) {
              onClinicChange(clinicId);
            }
          }}
          aria-label="Clínica"
        >
          {clinics.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          type="month"
          className="fin-input"
          value={month}
          onChange={(e) => e.target.value && onMonthChange(e.target.value)}
          aria-label="Mes"
        />

        <button
          type="button"
          className="fin-btn fin-btn--ghost"
          onClick={onManageCategories}
        >
          Categorías
        </button>

        <button
          type="button"
          className="fin-btn fin-btn--primary"
          onClick={onAddExpense}
        >
          Agregar gasto
        </button>
      </div>
    </header>
  );
}
