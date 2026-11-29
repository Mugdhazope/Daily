import { SimpleGrid, Text } from '@mantine/core'
import type { MonthlySnapshot } from '../../types'
import { MetricStat } from '../common/MetricStat'
import styles from './MonthlySnapshotCard.module.css'

interface MonthlySnapshotCardProps {
  snapshot: MonthlySnapshot
}

export function MonthlySnapshotCard({ snapshot }: MonthlySnapshotCardProps) {
  return (
    <section className={styles.card}>
      <Text className={styles.title}>Monthly snapshot</Text>
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
        <MetricStat label="Spent" value={snapshot.totalSpent} />
        <MetricStat label="Allowance" value={snapshot.monthlyAllowance} />
        <MetricStat label="Remaining" value={Math.max(snapshot.remaining, 0)} />
        <MetricStat label="Avg daily" value={Math.round(snapshot.averageDaily)} />
      </SimpleGrid>
    </section>
  )
}
