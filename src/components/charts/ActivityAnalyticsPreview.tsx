import { Group, SimpleGrid, Stack, Text } from '@mantine/core'
import { useMemo } from 'react'
import { useFinanceStore } from '../../store/financeStore'
import { formatINR } from '../../utils/currency'
import {
  computeCategoryBreakdown,
  spendingByDay,
} from '../../utils/dailyAllowance'
import { computeTrendStats } from '../../utils/insights'
import {
  computeWeeklySavings,
  getEffectiveDailyLimit,
} from '../../utils/spendingLimits'
import { GlassCard } from '../common/GlassCard'
import { CategoryDonutChart } from './CategoryDonutChart'
import { SpendingTrendChart } from './SpendingTrendChart'
import styles from './ActivityAnalyticsPreview.module.css'

export function ActivityAnalyticsPreview() {
  const transactions = useFinanceStore((s) => s.transactions)
  const budget = useFinanceStore((s) => s.budget)
  const limitHistory = useFinanceStore((s) => s.limitHistory)

  const trend = useMemo(() => spendingByDay(transactions).slice(-14), [transactions])
  const categories = useMemo(
    () => computeCategoryBreakdown(transactions).slice(0, 5),
    [transactions],
  )
  const stats = useMemo(() => computeTrendStats(transactions), [transactions])
  const limit = useMemo(
    () => getEffectiveDailyLimit(limitHistory, budget.dailyAllowance),
    [limitHistory, budget.dailyAllowance],
  )
  const weekSavings = useMemo(
    () => computeWeeklySavings(transactions, limit),
    [transactions, limit],
  )

  return (
    <GlassCard variant="elevated" padding="md" className={styles.root}>
      <Text className={styles.title}>Analytics</Text>
      <div className={styles.chart}>
        <SpendingTrendChart data={trend} />
      </div>
      <div className={styles.split}>
        <div className={styles.donut}>
          <CategoryDonutChart data={categories} height={140} />
        </div>
        <Stack gap={8} className={styles.metrics}>
          <Metric label="Avg daily" value={formatINR(Math.round(stats.averageDaily))} />
          <Metric
            label="Highest day"
            value={stats.highestDay?.label ?? '—'}
            hint={
              stats.highestDay
                ? formatINR(stats.highestDay.amount)
                : undefined
            }
          />
          <Metric
            label="Week savings"
            value={formatINR(Math.max(weekSavings, 0))}
            tone="mint"
          />
        </Stack>
      </div>
      <SimpleGrid cols={2} spacing={8} mt="sm">
        <Group gap={6} className={styles.chip}>
          <span className={styles.dot} data-tone="violet" />
          <Text size="xs" c="dimmed">
            Discretionary {formatINR(Math.round(stats.discretionary))}
          </Text>
        </Group>
        <Group gap={6} className={styles.chip}>
          <span className={styles.dot} data-tone="mint" />
          <Text size="xs" c="dimmed">
            Top {stats.highestCategory?.name ?? '—'}
          </Text>
        </Group>
      </SimpleGrid>
    </GlassCard>
  )
}

function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'mint'
}) {
  return (
    <div className={styles.metric}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={700} size="sm" className="tabular-nums" c={tone === 'mint' ? 'success' : undefined}>
        {value}
      </Text>
      {hint ? (
        <Text size="xs" c="dimmed" className="tabular-nums">
          {hint}
        </Text>
      ) : null}
    </div>
  )
}
