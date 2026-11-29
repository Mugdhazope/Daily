import type {
  BudgetConfig,
  CategorySpend,
  DailyAllowanceSummary,
  MonthlySnapshot,
  Transaction,
} from '../types'
import { categoryMap } from '../data/categories'
import { formatINR as fmt, formatPercent } from './currency'
import { dayjs, daysElapsedInMonth, isSameDay, type Dayjs } from './dates'

function activeExpenses(transactions: Transaction[]): Transaction[] {
  return transactions.filter((tx) => tx.type === 'expense' && !tx.ignored && !tx.duplicateOf)
}

function dailySpendOn(transactions: Transaction[], date: Dayjs): number {
  return activeExpenses(transactions)
    .filter((tx) => tx.spendingGroup === 'daily' && isSameDay(tx.datetime, date))
    .reduce((sum, tx) => sum + tx.amount, 0)
}

export function computeRollover(
  transactions: Transaction[],
  budget: BudgetConfig,
  asOf = dayjs(),
): number {
  if (budget.rollover === 'none') return 0

  const start = asOf.startOf('month')
  let rolled = 0

  for (let d = start; d.isBefore(asOf, 'day'); d = d.add(1, 'day')) {
    const spent = dailySpendOn(transactions, d)
    const leftover = budget.dailyAllowance - spent
    rolled += leftover
  }

  if (budget.rollover === 'capped') {
    return Math.min(Math.max(rolled, 0), budget.rolloverCap)
  }

  return Math.max(rolled, -budget.dailyAllowance * 7)
}

export function computeDailyAllowance(
  transactions: Transaction[],
  budget: BudgetConfig,
  asOf = dayjs(),
): DailyAllowanceSummary {
  const spentToday = dailySpendOn(transactions, asOf)
  const rolledIn = computeRollover(transactions, budget, asOf)
  const availableToday = budget.dailyAllowance + rolledIn - spentToday
  const remainingToday = availableToday
  const basePool = budget.dailyAllowance + Math.max(rolledIn, 0)
  const percentRemaining = basePool > 0 ? Math.max(0, (remainingToday / basePool) * 100) : 0
  const exceeded = remainingToday < 0
  const exceededBy = exceeded ? Math.abs(remainingToday) : 0

  let message: string
  if (exceeded) {
    message = `You've exceeded today's allowance by ${fmt(exceededBy)}. Your monthly budget is still on track.`
  } else if (percentRemaining >= 50) {
    message = `You're doing well. You have ${formatPercent(percentRemaining)} of today's allowance remaining.`
  } else if (percentRemaining >= 20) {
    message = `You've used most of today's allowance. ${formatPercent(percentRemaining)} remains.`
  } else {
    message = `Only ${formatPercent(percentRemaining)} of today's allowance left. Pace yourself for the rest of the day.`
  }

  return {
    dailyAllowance: budget.dailyAllowance,
    spentToday,
    remainingToday,
    availableToday,
    rolledIn,
    percentRemaining,
    exceeded,
    exceededBy,
    message,
  }
}

export function computeMonthlySnapshot(
  transactions: Transaction[],
  budget: BudgetConfig,
  asOf = dayjs(),
): MonthlySnapshot {
  const monthStart = asOf.startOf('month')
  const inMonth = activeExpenses(transactions).filter((tx) =>
    dayjs(tx.datetime).isSame(monthStart, 'month'),
  )
  const income = transactions.filter(
    (tx) =>
      tx.type === 'income' &&
      !tx.ignored &&
      dayjs(tx.datetime).isSame(monthStart, 'month'),
  )

  const totalSpent = inMonth.reduce((s, tx) => s + tx.amount, 0)
  const dailySpent = inMonth
    .filter((tx) => tx.spendingGroup === 'daily')
    .reduce((s, tx) => s + tx.amount, 0)
  const lifestyleSpent = inMonth
    .filter((tx) => tx.spendingGroup === 'lifestyle')
    .reduce((s, tx) => s + tx.amount, 0)
  const fixedSpent = inMonth
    .filter((tx) => tx.spendingGroup === 'fixed')
    .reduce((s, tx) => s + tx.amount, 0)
  const incomeReceived = income.reduce((s, tx) => s + tx.amount, 0)
  const days = Math.max(daysElapsedInMonth(asOf), 1)

  return {
    totalSpent,
    monthlyAllowance: budget.monthlyBudget,
    remaining: budget.monthlyBudget - totalSpent,
    averageDaily: totalSpent / days,
    lifestyleSpent,
    fixedSpent,
    dailySpent,
    incomeReceived,
    transactionCount: inMonth.length,
    averageTransaction: inMonth.length ? totalSpent / inMonth.length : 0,
  }
}

export function computeTodayCategoryBreakdown(
  transactions: Transaction[],
  asOf = dayjs(),
): CategorySpend[] {
  const today = activeExpenses(transactions).filter(
    (tx) => tx.spendingGroup === 'daily' && isSameDay(tx.datetime, asOf),
  )
  const totals = new Map<string, number>()
  for (const tx of today) {
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount)
  }
  const sum = [...totals.values()].reduce((a, b) => a + b, 0) || 1

  return [...totals.entries()]
    .map(([categoryId, amount]) => {
      const cat = categoryMap[categoryId]
      return {
        categoryId,
        name: cat?.name ?? categoryId,
        icon: cat?.icon ?? 'other',
        amount,
        percent: (amount / sum) * 100,
        color: cat?.color ?? '#858B98',
      }
    })
    .sort((a, b) => b.amount - a.amount)
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  asOf = dayjs(),
): CategorySpend[] {
  const monthStart = asOf.startOf('month')
  const inMonth = activeExpenses(transactions).filter((tx) =>
    dayjs(tx.datetime).isSame(monthStart, 'month'),
  )
  const totals = new Map<string, number>()
  for (const tx of inMonth) {
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount)
  }
  const sum = [...totals.values()].reduce((a, b) => a + b, 0) || 1

  return [...totals.entries()]
    .map(([categoryId, amount]) => {
      const cat = categoryMap[categoryId]
      return {
        categoryId,
        name: cat?.name ?? categoryId,
        icon: cat?.icon ?? 'other',
        amount,
        percent: (amount / sum) * 100,
        color: cat?.color ?? '#858B98',
      }
    })
    .sort((a, b) => b.amount - a.amount)
}

export function spendingByDay(
  transactions: Transaction[],
  asOf = dayjs(),
): { date: string; label: string; amount: number }[] {
  const start = asOf.startOf('month')
  const end = asOf
  const result: { date: string; label: string; amount: number }[] = []

  for (let d = start; d.isSameOrBefore(end, 'day'); d = d.add(1, 'day')) {
    const amount = activeExpenses(transactions)
      .filter((tx) => isSameDay(tx.datetime, d))
      .reduce((s, tx) => s + tx.amount, 0)
    result.push({
      date: d.format('YYYY-MM-DD'),
      label: d.format('D'),
      amount,
    })
  }
  return result
}

export function spendingByWeek(
  transactions: Transaction[],
  asOf = dayjs(),
): { date: string; label: string; amount: number }[] {
  const days = spendingByDay(transactions, asOf)
  const weeks: { date: string; label: string; amount: number }[] = []
  for (let i = 0; i < days.length; i += 7) {
    const chunk = days.slice(i, i + 7)
    const amount = chunk.reduce((s, d) => s + d.amount, 0)
    weeks.push({
      date: chunk[0]!.date,
      label: `W${Math.floor(i / 7) + 1}`,
      amount,
    })
  }
  return weeks
}
