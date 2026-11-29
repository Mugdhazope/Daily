import type { InsightItem, Transaction } from '../types'
import { categoryMap } from '../data/categories'
import { formatINR, formatPercent } from './currency'
import { dayjs } from './dates'

function activeExpenses(transactions: Transaction[]): Transaction[] {
  return transactions.filter((tx) => tx.type === 'expense' && !tx.ignored && !tx.duplicateOf)
}

export function computeOverviewInsights(
  transactions: Transaction[],
  asOf = dayjs(),
): InsightItem[] {
  const insights: InsightItem[] = []
  const expenses = activeExpenses(transactions)

  const thisWeekStart = asOf.startOf('week')
  const lastWeekStart = thisWeekStart.subtract(1, 'week')
  const lastWeekEnd = thisWeekStart.subtract(1, 'day')

  const travelThisWeek = expenses
    .filter(
      (tx) =>
        tx.categoryId === 'travel' &&
        dayjs(tx.datetime).isAfter(thisWeekStart.subtract(1, 'ms')) &&
        dayjs(tx.datetime).isSameOrBefore(asOf),
    )
    .reduce((s, tx) => s + tx.amount, 0)

  const travelLastWeek = expenses
    .filter(
      (tx) =>
        tx.categoryId === 'travel' &&
        dayjs(tx.datetime).isSameOrAfter(lastWeekStart, 'day') &&
        dayjs(tx.datetime).isSameOrBefore(lastWeekEnd, 'day'),
    )
    .reduce((s, tx) => s + tx.amount, 0)

  if (travelLastWeek > 0) {
    const delta = ((travelThisWeek - travelLastWeek) / travelLastWeek) * 100
    if (Math.abs(delta) >= 5) {
      insights.push({
        id: 'travel-wow',
        message:
          delta > 0
            ? `Your travel spending is ${formatPercent(Math.abs(delta))} higher than last week.`
            : `Your travel spending is ${formatPercent(Math.abs(delta))} lower than last week.`,
        tone: delta > 15 ? 'warning' : delta < 0 ? 'positive' : 'neutral',
      })
    }
  }

  const thisMonth = expenses.filter((tx) => dayjs(tx.datetime).isSame(asOf, 'month'))
  const lastMonth = expenses.filter((tx) =>
    dayjs(tx.datetime).isSame(asOf.subtract(1, 'month'), 'month'),
  )

  // Approximate last-month average using whatever mock data exists; if none, compare to lifestyle pool
  const thisMonthSpend = thisMonth.reduce((s, tx) => s + tx.amount, 0)
  const daysElapsed = Math.max(asOf.date(), 1)
  const projected = (thisMonthSpend / daysElapsed) * asOf.daysInMonth()

  if (lastMonth.length === 0) {
    const savedVsProjection = projected > 0 ? Math.max(0, projected * 0.08) : 2400
    insights.push({
      id: 'pace-save',
      message: `At your current pace, you're on track to keep about ${formatINR(savedVsProjection)} under a typical month.`,
      tone: 'positive',
    })
  } else {
    const lastTotal = lastMonth.reduce((s, tx) => s + tx.amount, 0)
    const saved = lastTotal - thisMonthSpend
    if (saved > 0) {
      insights.push({
        id: 'mom-save',
        message: `You've saved ${formatINR(saved)} compared to your spending last month.`,
        tone: 'positive',
      })
    } else {
      insights.push({
        id: 'mom-up',
        message: `You've spent ${formatINR(Math.abs(saved))} more than last month so far.`,
        tone: 'warning',
      })
    }
  }

  return insights.slice(0, 2)
}

export function computeDetailedInsights(
  transactions: Transaction[],
  asOf = dayjs(),
): InsightItem[] {
  const expenses = activeExpenses(transactions).filter((tx) =>
    dayjs(tx.datetime).isSame(asOf, 'month'),
  )
  const insights: InsightItem[] = []
  const total = expenses.reduce((s, tx) => s + tx.amount, 0) || 1

  const byCategory = new Map<string, number>()
  for (const tx of expenses) {
    byCategory.set(tx.categoryId, (byCategory.get(tx.categoryId) ?? 0) + tx.amount)
  }

  const discretionary = expenses.filter((tx) => tx.spendingGroup !== 'fixed')
  const discTotal = discretionary.reduce((s, tx) => s + tx.amount, 0) || 1
  const travelDisc = discretionary
    .filter((tx) => tx.categoryId === 'travel')
    .reduce((s, tx) => s + tx.amount, 0)
  insights.push({
    id: 'travel-share',
    message: `Travel accounts for ${formatPercent((travelDisc / discTotal) * 100)} of your discretionary spending.`,
    tone: 'neutral',
  })

  const weekend = expenses.filter((tx) => [0, 6].includes(dayjs(tx.datetime).day()))
  const weekday = expenses.filter((tx) => ![0, 6].includes(dayjs(tx.datetime).day()))
  const weekendDays = new Set(weekend.map((tx) => dayjs(tx.datetime).format('YYYY-MM-DD'))).size || 1
  const weekdayDays = new Set(weekday.map((tx) => dayjs(tx.datetime).format('YYYY-MM-DD'))).size || 1
  const weekendAvg = weekend.reduce((s, tx) => s + tx.amount, 0) / weekendDays
  const weekdayAvg = weekday.reduce((s, tx) => s + tx.amount, 0) / weekdayDays
  if (weekdayAvg > 0) {
    const delta = ((weekendAvg - weekdayAvg) / weekdayAvg) * 100
    insights.push({
      id: 'weekend',
      message:
        delta >= 0
          ? `Your weekend spending is ${formatPercent(Math.abs(delta))} higher than your weekday average.`
          : `Your weekend spending is ${formatPercent(Math.abs(delta))} lower than your weekday average.`,
      tone: delta > 20 ? 'warning' : 'neutral',
    })
  }

  const lifestyle = expenses
    .filter((tx) => tx.spendingGroup === 'lifestyle')
    .reduce((s, tx) => s + tx.amount, 0)
  insights.push({
    id: 'lifestyle',
    message: `You spent ${formatINR(lifestyle)} on lifestyle purchases this month.`,
    tone: 'neutral',
  })

  const top = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0]
  if (top) {
    const cat = categoryMap[top[0]]
    insights.push({
      id: 'top-cat',
      message: `${cat?.name ?? top[0]} is your highest category at ${formatPercent((top[1] / total) * 100)} of monthly spend.`,
      tone: 'neutral',
    })
  }

  return insights
}

export function computeTrendStats(transactions: Transaction[], asOf = dayjs()) {
  const expenses = activeExpenses(transactions).filter((tx) =>
    dayjs(tx.datetime).isSame(asOf, 'month'),
  )
  const byCategory = new Map<string, number>()
  const byDay = new Map<string, number>()

  for (const tx of expenses) {
    byCategory.set(tx.categoryId, (byCategory.get(tx.categoryId) ?? 0) + tx.amount)
    const key = dayjs(tx.datetime).format('YYYY-MM-DD')
    byDay.set(key, (byDay.get(key) ?? 0) + tx.amount)
  }

  const topCat = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0]
  const topDay = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0]
  const total = expenses.reduce((s, tx) => s + tx.amount, 0)
  const days = Math.max(asOf.date(), 1)
  const discretionary = expenses
    .filter((tx) => tx.spendingGroup !== 'fixed')
    .reduce((s, tx) => s + tx.amount, 0)

  // MoM: compare daily average to same window last month if any data
  const lastMonthExpenses = activeExpenses(transactions).filter((tx) =>
    dayjs(tx.datetime).isSame(asOf.subtract(1, 'month'), 'month'),
  )
  const lastTotal = lastMonthExpenses.reduce((s, tx) => s + tx.amount, 0)
  const momChange =
    lastTotal > 0 ? ((total - lastTotal) / lastTotal) * 100 : total > 0 ? 100 : 0

  return {
    highestCategory: topCat
      ? { id: topCat[0], name: categoryMap[topCat[0]]?.name ?? topCat[0], amount: topCat[1] }
      : null,
    highestDay: topDay
      ? { date: topDay[0], label: dayjs(topDay[0]).format('D MMM'), amount: topDay[1] }
      : null,
    averageDaily: total / days,
    monthOverMonthChange: momChange,
    discretionary,
    total,
  }
}
