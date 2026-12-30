import { useState } from "react";
import Loading from "../../../../../assets/shared/components/LoadingScreen";
import CategoryManagerModal from "../components/CategoryManagerModal";
import ExpenseFormModal from "../components/ExpenseFormModal";
import ExpensesTable from "../components/ExpensesTable";
import FinanceHeader from "../components/FinanceHeader";
import FinanceOverview from "../components/FinanceOverview";
import { useFinance } from "../hooks/useFinance";
import type { FormState } from "../types/financeTypes";
import "../css/Financemodule.css";
import "../css/FinanceResponsive.css";

export default function FinancesPage() {
  const finance = useFinance();
  const [form, setForm] = useState<FormState>(null);
  const [showCategories, setShowCategories] = useState(false);
  const { summary, filters } = finance;
  const periodKey = `${finance.clinicId}-${filters.month}`;

  if (finance.loading && !summary) {
    return (
      <div className="fin">
        <div className="fin__container">
          <Loading variant="section" />
        </div>
      </div>
    );
  }

  return (
    <div className="fin">
      <div className="fin__container">
        <FinanceHeader
          clinics={finance.clinics}
          activeClinicId={finance.activeClinic?.id}
          month={filters.month}
          onClinicChange={finance.setActiveClinic}
          onMonthChange={(month) => finance.setFilter("month", month)}
          onManageCategories={() => setShowCategories(true)}
          onAddExpense={() => setForm({ expense: null })}
        />

        {finance.error && <div className="fin-alert">{finance.error}</div>}

        <div className="fin-body">
          {summary && <FinanceOverview summary={summary} periodKey={periodKey} />}

          <ExpensesTable
            key={periodKey}
            expenses={finance.expenses}
            loading={finance.expensesLoading}
            page={finance.page}
            total={finance.expensePage?.total ?? 0}
            pageCount={finance.expensePage?.last_page ?? 1}
            onPageChange={finance.setPage}
            search={filters.search}
            status={filters.status}
            onSearch={(search) => finance.setFilter("search", search)}
            onStatus={(status) => finance.setFilter("status", status)}
            onPay={finance.payExpense}
            paying={finance.isPaying}
            onEdit={(expense) => setForm({ expense })}
            onDelete={finance.removeExpense}
          />
        </div>

        {form && (
          <ExpenseFormModal
            clinics={finance.clinics}
            initial={form.expense}
            saveExpense={finance.saveExpense}
            saving={finance.isSaving}
            onClose={() => setForm(null)}
          />
        )}
        {showCategories && (
          <CategoryManagerModal onClose={() => setShowCategories(false)} />
        )}
      </div>
    </div>
  );
}
