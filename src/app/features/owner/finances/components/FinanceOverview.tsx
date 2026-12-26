import type { Summary } from "../types/financeTypes";
import CategoryBreakdown from "./CategoryBreakdown";
import FinanceBalances from "./FinanceBalances";
import FinanceHero from "./FinanceHero";
import FinanceTrend from "./FinanceTrend";

type Props = {
  summary: Summary;
  periodKey: string;
};

export default function FinanceOverview({ summary, periodKey }: Props) {
  return (
    <>
      <FinanceHero summary={summary} />
      <FinanceBalances summary={summary} />
      <div className="fin-panels">
        <CategoryBreakdown key={periodKey} categories={summary.byCategory} />
        <FinanceTrend trend={summary.trend} />
      </div>
    </>
  );
}
