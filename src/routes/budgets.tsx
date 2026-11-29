import { Group, SegmentedControl, SimpleGrid, Stack, Text } from '@mantine/core'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { CategoryDonutChart } from '../components/charts/CategoryDonutChart'
import { SpendingTrendChart } from '../components/charts/SpendingTrendChart'
import { GlassCard } from '../components/common/GlassCard'
import { ProgressMeter } from '../components/common/ProgressMeter'
import { useFinanceStore } from '../store/financeStore'
import {
  computeCategoryBreakdown,
  computeDailyAllowance,
  computeMonthlySnapshot,
  spendingByDay,
} from '../utils/dailyAllowance'
import { formatINR, formatPercent } from '../utils/currency'
import { dayjs } from '../utils/dates'
import {
  computePeriodStats,
  getActiveLimitPeriod,
  getEffectiveDailyLimit,
} from '../utils/spendingLimits'
import styles from './budgets.module.css'

export const Route = createFileRoute('/budgets')({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: (search.tab as string) || 'analytics',
  }),
  component: BudgetsPage,
})

function MiniRing({ value, color }: { value: number; color: string }) {
  const size = 56
  const stroke = 6
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.min(Math.max(value, 0), 100) / 100
  return (
    <svg width={size} height={size} className={styles.miniRing}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--daily-ring-track)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  )
}

function BudgetsPage() {
  const { tab } = Route.useSearch()
  const navigate = useNavigate()
  const budget = useFinanceStore((s) => s.budget)
  const transactions = useFinanceStore((s) => s.transactions)
  const limitHistory = useFinanceStore((s) => s.limitHistory)
  const setLimitSheetOpen = useFinanceStore((s) => s.setLimitSheetOpen)
  const setTripSheetOpen = useFinanceStore((s) => s.setTripSheetOpen)
  const [localTab, setLocalTab] = useState(tab)

  useEffect(() => {
    setLocalTab(tab)
  }, [tab])

  const effectiveLimit = useMemo(
    () => getEffectiveDailyLimit(limitHistory, budget.dailyAllowance),
    [limitHistory, budget.dailyAllowance],
  )
  const daily = useMemo(
    () =>
      computeDailyAllowance(transactions, { ...budget, dailyAllowance: effectiveLimit }),
    [transactions, budget, effectiveLimit],
  )
  const monthly = useMemo(
    () => computeMonthlySnapshot(transactions, budget),
    [transactions, budget],
  )
  const active = useMemo(() => getActiveLimitPeriod(limitHistory), [limitHistory])
  const categories = useMemo(() => computeCategoryBreakdown(transactions), [transactions])
  const trend = useMemo(() => spendingByDay(transactions), [transactions])

  const lifestylePct = Math.min(
    100,
    (monthly.lifestyleSpent / Math.max(budget.lifestyleAllowance, 1)) * 100,
  )
  const fixedPct = Math.min(
    100,
    (monthly.fixedSpent / Math.max(budget.fixedAllocation, 1)) * 100,
  )
  const dailyPct = Math.min(
    100,
    (daily.spentToday / Math.max(effectiveLimit, 1)) * 100,
  )

  const setTab = (value: string) => {
    setLocalTab(value)
    void navigate({ to: '/budgets', search: { tab: value } })
  }

  const historySorted = [...limitHistory].sort(
    (a, b) => dayjs(b.startDate).valueOf() - dayjs(a.startDate).valueOf(),
  )

  return (
    <Stack gap="md">
      <header>
        <Text className={styles.title}>Budgets</Text>
        <Text className={styles.subtitle}>Needs, lifestyle, and fixed — at a glance.</Text>
      </header>

      <SegmentedControl
        fullWidth
        value={localTab}
        onChange={setTab}
        data={[
          { label: 'Current', value: 'current' },
          { label: 'History', value: 'history' },
          { label: 'Analytics', value: 'analytics' },
        ]}
      />

      {localTab === 'current' ? (
        <>
          <GlassCard
            variant="elevated"
            padding="md"
            onClick={() => setLimitSheetOpen(true, 'daily')}
            interactive
          >
            <Group justify="space-between" align="center">
              <div>
                <Text className={styles.cardTitle}>Needs / Daily</Text>
                <Text className={`${styles.big} tabular-nums`}>
                  {formatINR(Math.max(daily.availableToday, 0))}
                </Text>
                <Text size="xs" c="dimmed">
                  of {formatINR(effectiveLimit)} today
                </Text>
              </div>
              <MiniRing value={dailyPct} color="var(--daily-mint)" />
            </Group>
          </GlassCard>

          <GlassCard variant="elevated" padding="md">
            <Group justify="space-between" align="center">
              <div>
                <Text className={styles.cardTitle}>Lifestyle</Text>
                <Text className={`${styles.big} tabular-nums`}>
                  {formatINR(Math.max(budget.lifestyleAllowance - monthly.lifestyleSpent, 0))}
                </Text>
                <Text size="xs" c="dimmed">
                  left of {formatINR(budget.lifestyleAllowance)}
                </Text>
              </div>
              <MiniRing value={lifestylePct} color="#E07A5F" />
            </Group>
            <ProgressMeter value={lifestylePct} color="#E07A5F" />
          </GlassCard>

          <GlassCard variant="elevated" padding="md">
            <Group justify="space-between" align="center">
              <div>
                <Text className={styles.cardTitle}>Fixed Expenses</Text>
                <Text className={`${styles.big} tabular-nums`}>
                  {formatINR(Math.max(budget.fixedAllocation - monthly.fixedSpent, 0))}
                </Text>
                <Text size="xs" c="dimmed">
                  of {formatINR(budget.fixedAllocation)} allocated
                </Text>
              </div>
              <MiniRing value={fixedPct} color="var(--daily-accent)" />
            </Group>
            <ProgressMeter value={fixedPct} color="var(--daily-accent)" />
          </GlassCard>

          <Group grow>
            <GlassCard
              variant="tile"
              interactive
              padding="sm"
              onClick={() => setLimitSheetOpen(true, 'daily')}
            >
              <Text size="sm" fw={650} ta="center">
                Boost Limit
              </Text>
            </GlassCard>
            <GlassCard variant="tile" interactive padding="sm" onClick={() => setTripSheetOpen(true)}>
              <Text size="sm" fw={650} ta="center">
                Trip Mode
              </Text>
            </GlassCard>
          </Group>

          {active ? (
            <GlassCard variant="accent" padding="md">
              <Text size="xs" c="dimmed" tt="uppercase" fw={650} mb={6}>
                Active limit
              </Text>
              <Text fw={700}>
                {formatINR(active.dailyLimit)}/day · {active.reason || active.kind}
              </Text>
            </GlassCard>
          ) : null}
        </>
      ) : null}

      {localTab === 'history' ? (
        <Stack gap="sm">
          {historySorted.map((period) => {
            const stats = computePeriodStats(period, transactions)
            const isActive = active?.id === period.id
            return (
              <GlassCard
                key={period.id}
                variant={isActive ? 'accent' : 'elevated'}
                padding="md"
                className={isActive ? styles.historyActive : styles.historyCard}
              >
                <Group justify="space-between" mb={6}>
                  <Text fw={700}>
                    {dayjs(period.startDate).format('D MMM')}
                    {' – '}
                    {period.endDate ? dayjs(period.endDate).format('D MMM') : 'Ongoing'}
                  </Text>
                  {isActive ? <span className={styles.badge}>Active</span> : null}
                </Group>
                <Text className="tabular-nums" fw={700} size="lg">
                  {formatINR(period.dailyLimit)}
                  <Text span size="sm" c="dimmed" fw={500}>
                    /day
                  </Text>
                </Text>
                <Text size="sm" c="dimmed" mt={4}>
                  Was {formatINR(period.previousDailyLimit)}/day ·{' '}
                  {period.tripName || period.reason || period.kind}
                </Text>
                <SimpleGrid cols={3} mt="sm">
                  <div>
                    <Text size="xs" c="dimmed">
                      Avg / day
                    </Text>
                    <Text size="sm" fw={600} className="tabular-nums">
                      {formatINR(Math.round(stats.averageDaily))}
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      Total
                    </Text>
                    <Text size="sm" fw={600} className="tabular-nums">
                      {formatINR(stats.total)}
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed">
                      Savings
                    </Text>
                    <Text size="sm" fw={600} className="tabular-nums">
                      {formatINR(Math.max(stats.savings, 0))}
                    </Text>
                  </div>
                </SimpleGrid>
              </GlassCard>
            )
          })}
        </Stack>
      ) : null}

      {localTab === 'analytics' ? (
        <Stack gap="md">
          <GlassCard variant="elevated" padding="md">
            <Text className={styles.cardTitle} mb="sm">
              Spending trend
            </Text>
            <SpendingTrendChart data={trend} height={220} />
          </GlassCard>
          <GlassCard variant="elevated" padding="md">
            <Text className={styles.cardTitle}>Categories</Text>
            <CategoryDonutChart data={categories} />
            <Stack gap={6} mt="sm">
              {categories.slice(0, 5).map((c) => (
                <Group key={c.categoryId} justify="space-between">
                  <Text size="sm">{c.name}</Text>
                  <Text size="sm" c="dimmed" className="tabular-nums">
                    {formatPercent(c.percent, 0)}
                  </Text>
                </Group>
              ))}
            </Stack>
          </GlassCard>
        </Stack>
      ) : null}
    </Stack>
  )
}
