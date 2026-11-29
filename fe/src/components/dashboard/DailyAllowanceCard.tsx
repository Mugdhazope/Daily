import { Group, Stack, Text } from '@mantine/core'
import type { DailyAllowanceSummary } from '../../types'
import { MoneyText } from '../common/MoneyText'
import { ProgressMeter } from '../common/ProgressMeter'
import styles from './DailyAllowanceCard.module.css'

interface DailyAllowanceCardProps {
  summary: DailyAllowanceSummary
}

export function DailyAllowanceCard({ summary }: DailyAllowanceCardProps) {
  const usedPercent = summary.exceeded
    ? 100
    : Math.min(100, 100 - summary.percentRemaining)

  return (
    <section className={styles.card}>
      <Text className={styles.eyebrow}>Available to spend today</Text>
      <MoneyText
        amount={Math.abs(summary.availableToday)}
        emphasize
        className={summary.exceeded ? styles.negative : undefined}
      />
      {summary.exceeded ? (
        <Text size="sm" c="dimmed" mt={4}>
          over by the amount above
        </Text>
      ) : null}

      <ProgressMeter
        value={usedPercent}
        danger={summary.exceeded}
        color="var(--daily-success)"
      />

      <Group justify="space-between" mt="md" gap="xs" wrap="wrap">
        <Stat label="Daily allowance" amount={summary.dailyAllowance} />
        <Stat label="Spent today" amount={summary.spentToday} />
        <Stat
          label="Remaining"
          amount={Math.max(summary.remainingToday, 0)}
          danger={summary.exceeded}
        />
      </Group>

      {summary.rolledIn !== 0 ? (
        <Text size="xs" c="dimmed" mt="sm">
          Rollover {summary.rolledIn >= 0 ? 'available' : 'deficit'}:{' '}
          <span className="tabular-nums">
            {summary.rolledIn >= 0 ? '+' : '−'}₹
            {Math.abs(summary.rolledIn).toLocaleString('en-IN')}
          </span>
        </Text>
      ) : null}

      <Text className={styles.message}>{summary.message}</Text>
    </section>
  )
}

function Stat({
  label,
  amount,
  danger,
}: {
  label: string
  amount: number
  danger?: boolean
}) {
  return (
    <Stack gap={2}>
      <Text className={styles.statLabel}>{label}</Text>
      <Text fw={600} size="sm" className="tabular-nums" c={danger ? 'danger' : undefined}>
        ₹{amount.toLocaleString('en-IN')}
      </Text>
    </Stack>
  )
}
