import { Stack, Text } from '@mantine/core'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  title: string
  description: string
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <Stack gap={6} className={styles.root} align="center">
      <Text fw={560} size="sm">
        {title}
      </Text>
      <Text size="sm" c="dimmed" ta="center" maw={280}>
        {description}
      </Text>
    </Stack>
  )
}
