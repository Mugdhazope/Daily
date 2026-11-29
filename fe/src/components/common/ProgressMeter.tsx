import { Progress } from '@mantine/core'
import styles from './ProgressMeter.module.css'

interface ProgressMeterProps {
  value: number
  color?: string
  size?: number
  danger?: boolean
}

export function ProgressMeter({
  value,
  color = 'var(--daily-accent)',
  size = 6,
  danger = false,
}: ProgressMeterProps) {
  const clamped = Math.min(Math.max(value, 0), 100)
  return (
    <Progress
      value={clamped}
      size={size}
      radius="xl"
      className={styles.progress}
      color={danger ? 'danger' : undefined}
      styles={{
        root: { background: 'var(--daily-border)' },
        section: {
          background: danger ? 'var(--daily-danger)' : color,
          transition: 'width 420ms ease',
        },
      }}
    />
  )
}
