import { Group, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { ActivityAnalyticsPreview } from '../components/charts/ActivityAnalyticsPreview'
import { GlassCard } from '../components/common/GlassCard'
import { ProgressMeter } from '../components/common/ProgressMeter'
import { TransactionDetailSheet } from '../components/transactions/TransactionDetailSheet'
import { TransactionRow } from '../components/transactions/TransactionRow'
import { useFinanceStore } from '../store/financeStore'
import type { Transaction } from '../types'
import { formatINR } from '../utils/currency'
import { dayjs, formatRelativeDayLabel } from '../utils/dates'
import { getActiveTrip } from '../utils/spendingLimits'
import styles from './transactions.module.css'

export const Route = createFileRoute('/transactions')({
  component: ActivityPage,
})

type Chip = 'all' | 'daily' | 'trip' | 'custom'

function ActivityPage() {
  const transactions = useFinanceStore((s) => s.transactions)
  const limitHistory = useFinanceStore((s) => s.limitHistory)
  const [chip, setChip] = useState<Chip>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Transaction | null>(null)

  const trip = useMemo(() => getActiveTrip(limitHistory), [limitHistory])

  const filtered = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (search && !tx.merchant.toLowerCase().includes(search.toLowerCase())) return false
        if (chip === 'daily' && tx.spendingGroup !== 'daily') return false
        if (chip === 'custom' && tx.spendingGroup === 'daily') return false
        if (chip === 'trip' && trip) {
          const start = dayjs(trip.startDate)
          const end = trip.endDate ? dayjs(trip.endDate) : dayjs()
          return (
            dayjs(tx.datetime).isSameOrAfter(start, 'day') &&
            dayjs(tx.datetime).isSameOrBefore(end, 'day')
          )
        }
        if (chip === 'trip' && !trip) return false
        return true
      })
      .sort((a, b) => dayjs(b.datetime).valueOf() - dayjs(a.datetime).valueOf())
  }, [transactions, chip, search, trip])

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const tx of filtered) {
      const key = dayjs(tx.datetime).format('YYYY-MM-DD')
      const list = map.get(key) ?? []
      list.push(tx)
      map.set(key, list)
    }
    return [...map.entries()]
  }, [filtered])

  const tripSpent = useMemo(() => {
    if (!trip) return 0
    return transactions
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          !tx.ignored &&
          !tx.duplicateOf &&
          dayjs(tx.datetime).isSameOrAfter(dayjs(trip.startDate), 'day') &&
          dayjs(tx.datetime).isSameOrBefore(dayjs(trip.endDate ?? undefined), 'day'),
      )
      .reduce((s, tx) => s + tx.amount, 0)
  }, [transactions, trip])

  const chips: { id: Chip; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'daily', label: 'Daily' },
    { id: 'trip', label: trip?.tripName ? `Trip (${trip.destination || trip.tripName})` : 'Trip' },
    { id: 'custom', label: 'Custom' },
  ]

  return (
    <Stack gap="md">
      <header>
        <Text className={styles.title}>Activity</Text>
      </header>

      <ActivityAnalyticsPreview />

      <TextInput
        placeholder="Search"
        leftSection={<IconSearch size={16} />}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
        radius="xl"
        classNames={{ input: styles.search }}
      />

      <div className={styles.chips}>
        {chips.map((c) => (
          <UnstyledButton
            key={c.id}
            className={`${styles.chip} ${chip === c.id ? styles.chipActive : ''}`}
            onClick={() => setChip(c.id)}
          >
            {c.label}
          </UnstyledButton>
        ))}
      </div>

      {trip && (chip === 'all' || chip === 'trip') ? (
        <GlassCard variant="accent" padding="md">
          <Group justify="space-between" mb={6}>
            <Text fw={700}>{trip.tripName}</Text>
            <Text size="sm" c="dimmed" className="tabular-nums">
              {formatINR(tripSpent)} of {formatINR(trip.totalTripBudget ?? 0)}
            </Text>
          </Group>
          <ProgressMeter
            value={
              trip.totalTripBudget
                ? Math.min((tripSpent / trip.totalTripBudget) * 100, 100)
                : 0
            }
            color="var(--daily-accent)"
          />
        </GlassCard>
      ) : null}

      {grouped.length === 0 ? (
        <GlassCard variant="panel">
          <Text size="sm" c="dimmed">
            No transactions match your filters.
          </Text>
        </GlassCard>
      ) : (
        grouped.map(([day, items]) => {
          const dayTotal = items
            .filter((t) => t.type === 'expense' && !t.ignored)
            .reduce((s, t) => s + t.amount, 0)
          return (
            <GlassCard key={day} variant="elevated" padding="md">
              <Group justify="space-between" mb={6}>
                <Text className={styles.dayLabel}>
                  {formatRelativeDayLabel(items[0]!.datetime)}
                </Text>
                <Text size="xs" c="dimmed" className="tabular-nums" fw={650}>
                  {formatINR(dayTotal)}
                </Text>
              </Group>
              <Stack gap={0}>
                {items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    showPayment
                    onClick={() => setSelected(tx)}
                  />
                ))}
              </Stack>
            </GlassCard>
          )
        })
      )}

      <TransactionDetailSheet
        transaction={selected}
        opened={!!selected}
        onClose={() => setSelected(null)}
      />
    </Stack>
  )
}
