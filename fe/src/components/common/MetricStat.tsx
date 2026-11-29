import { Stack, Text } from '@mantine/core'
import { MoneyText } from './MoneyText'
import styles from './MetricStat.module.css'

interface MetricStatProps {
  label: string
  value: number | string
  isMoney?: boolean
  hint?: string
}

export function MetricStat({ label, value, isMoney = true, hint }: MetricStatProps) {
  return (
    <Stack gap={4} className={styles.root}>
      <Text className={styles.label}>{label}</Text>
      {isMoney && typeof value === 'number' ? (
        <MoneyText amount={value} fw={600} size="lg" />
      ) : (
        <Text fw={600} size="lg" className="tabular-nums">
          {value}
        </Text>
      )}
      {hint ? (
        <Text size="xs" c="dimmed">
          {hint}
        </Text>
      ) : null}
    </Stack>
  )
}
