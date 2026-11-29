import { Stack, Text } from '@mantine/core'
import type { InsightItem } from '../../types'
import styles from './InsightList.module.css'

interface InsightListProps {
  insights: InsightItem[]
  title?: string
}

export function InsightList({ insights, title = 'Recent insights' }: InsightListProps) {
  return (
    <section className={styles.card}>
      <Text className={styles.title}>{title}</Text>
      <Stack gap="sm">
        {insights.map((insight) => (
          <div key={insight.id} className={styles.item} data-tone={insight.tone}>
            <Text size="sm" lh={1.45}>
              {insight.message}
            </Text>
          </div>
        ))}
      </Stack>
    </section>
  )
}
