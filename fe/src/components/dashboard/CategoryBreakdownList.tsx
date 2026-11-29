import { Group, Stack, Text } from '@mantine/core'
import type { CategorySpend } from '../../types'
import { CategoryIcon } from '../common/CategoryIcon'
import { ProgressMeter } from '../common/ProgressMeter'
import styles from './CategoryBreakdownList.module.css'

interface CategoryBreakdownListProps {
  items: CategorySpend[]
  title?: string
}

export function CategoryBreakdownList({
  items,
  title = 'Today by category',
}: CategoryBreakdownListProps) {
  if (!items.length) {
    return (
      <section className={styles.card}>
        <Text className={styles.title}>{title}</Text>
        <Text size="sm" c="dimmed">
          No spending in this period yet.
        </Text>
      </section>
    )
  }

  return (
    <section className={styles.card}>
      <Text className={styles.title}>{title}</Text>
      <Stack gap="sm">
        {items.map((item) => (
          <div key={item.categoryId}>
            <Group justify="space-between" mb={6}>
              <Group gap="xs">
                <CategoryIcon icon={item.icon} color={item.color} size={28} />
                <Text size="sm" fw={500}>
                  {item.name}
                </Text>
              </Group>
              <Text size="sm" fw={600} className="tabular-nums">
                ₹{item.amount.toLocaleString('en-IN')}
              </Text>
            </Group>
            <ProgressMeter value={item.percent} color={item.color} size={4} />
          </div>
        ))}
      </Stack>
    </section>
  )
}
