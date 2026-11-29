import type { SpendingLimitPeriod, Transaction } from '../types'
import { dayjs, type Dayjs } from './dates'

export function getActiveLimitPeriod(
  history: SpendingLimitPeriod[],
  asOf: Dayjs = dayjs(),
): SpendingLimitPeriod | null {
  const sorted = [...history].sort(
    (a, b) => dayjs(b.startDate).valueOf() - dayjs(a.startDate).valueOf(),
  )
  for (const period of sorted) {
    const start = dayjs(period.startDate).startOf('day')
    const end = period.endDate ? dayjs(period.endDate).endOf('day') : null
    if (asOf.isBefore(start, 'day')) continue
    if (end && asOf.isAfter(end, 'day')) continue
    return period
  }
  return sorted[0] ?? null
}

export function getEffectiveDailyLimit(
  history: SpendingLimitPeriod[],
  fallback: number,
  asOf: Dayjs = dayjs(),
): number {
  return getActiveLimitPeriod(history, asOf)?.dailyLimit ?? fallback
}

export function getActiveTrip(history: SpendingLimitPeriod[], asOf = dayjs()) {
  const active = getActiveLimitPeriod(history, asOf)
  return active?.kind === 'trip' ? active : null
}

export function computePeriodStats(
  period: SpendingLimitPeriod,
  transactions: Transaction[],
) {
  const start = dayjs(period.startDate).startOf('day')
  const end = period.endDate ? dayjs(period.endDate).endOf('day') : dayjs().endOf('day')
  const expenses = transactions.filter(
    (tx) =>
      tx.type === 'expense' &&
      !tx.ignored &&
      !tx.duplicateOf &&
      dayjs(tx.datetime).isSameOrAfter(start) &&
      dayjs(tx.datetime).isSameOrBefore(end),
  )
  const total = expenses.reduce((s, tx) => s + tx.amount, 0)
  const days = Math.max(end.diff(start, 'day') + 1, 1)
  const averageDaily = total / days
  const allowanceTotal = period.dailyLimit * days
  const savings = allowanceTotal - total
  return { total, days, averageDaily, savings, allowanceTotal }
}

export function computeWeeklySavings(
  transactions: Transaction[],
  dailyLimit: number,
  asOf = dayjs(),
): number {
  const start = asOf.startOf('week')
  let saved = 0
  for (let d = start; d.isSameOrBefore(asOf, 'day'); d = d.add(1, 'day')) {
    const spent = transactions
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          !tx.ignored &&
          !tx.duplicateOf &&
          tx.spendingGroup === 'daily' &&
          dayjs(tx.datetime).isSame(d, 'day'),
      )
      .reduce((s, tx) => s + tx.amount, 0)
    saved += dailyLimit - spent
  }
  return saved
}

export function closeOpenPeriods(
  history: SpendingLimitPeriod[],
  beforeDate: string,
): SpendingLimitPeriod[] {
  return history.map((p) =>
    p.endDate === null
      ? { ...p, endDate: dayjs(beforeDate).subtract(1, 'day').endOf('day').toISOString() }
      : p,
  )
}
