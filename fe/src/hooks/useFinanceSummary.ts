import { useMemo } from 'react'
import { useFinanceStore } from '../store/financeStore'
import {
  computeDailyAllowance,
  computeMonthlySnapshot,
  computeTodayCategoryBreakdown,
} from '../utils/dailyAllowance'
import { computeOverviewInsights } from '../utils/insights'

export function useFinanceSummary() {
  const transactions = useFinanceStore((s) => s.transactions)
  const budget = useFinanceStore((s) => s.budget)

  return useMemo(
    () => ({
      daily: computeDailyAllowance(transactions, budget),
      monthly: computeMonthlySnapshot(transactions, budget),
      categoriesToday: computeTodayCategoryBreakdown(transactions),
      insights: computeOverviewInsights(transactions),
    }),
    [transactions, budget],
  )
}
