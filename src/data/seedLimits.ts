import dayjs from 'dayjs'
import type { SpendingLimitPeriod } from '../types'

const monthStart = dayjs().startOf('month')

/** Historical + current limit periods for demo. Never overwrite; append new periods. */
export const seedLimitHistory: SpendingLimitPeriod[] = [
  {
    id: 'limit-default',
    kind: 'default',
    dailyLimit: 2000,
    startDate: monthStart.toISOString(),
    endDate: monthStart.add(13, 'day').endOf('day').toISOString(),
    reason: 'Default allowance',
    autoRestore: false,
    previousDailyLimit: 2000,
  },
  {
    id: 'limit-event',
    kind: 'boost',
    dailyLimit: 2500,
    startDate: monthStart.add(14, 'day').toISOString(),
    endDate: dayjs().subtract(1, 'day').endOf('day').toISOString(),
    reason: 'Event week',
    autoRestore: true,
    previousDailyLimit: 2000,
  },
  {
    id: 'limit-current',
    kind: 'default',
    dailyLimit: 2000,
    startDate: dayjs().startOf('day').toISOString(),
    endDate: null,
    reason: 'Default allowance',
    autoRestore: false,
    previousDailyLimit: 2500,
  },
]
