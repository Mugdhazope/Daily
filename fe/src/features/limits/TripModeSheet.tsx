import { Button, NumberInput, Stack, Switch, Text, TextInput } from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { notifications } from '@mantine/notifications'
import { IconPlane } from '@tabler/icons-react'
import { useState } from 'react'
import { GlassCard } from '../../components/common/GlassCard'
import { IconTile } from '../../components/common/IconTile'
import { IOSSheet } from '../../components/common/IOSSheet'
import { useFinanceStore } from '../../store/financeStore'
import { formatINR } from '../../utils/currency'
import { dayjs } from '../../utils/dates'
import styles from './TripModeSheet.module.css'

export function TripModeSheet() {
  const opened = useFinanceStore((s) => s.tripSheetOpen)
  const setOpen = useFinanceStore((s) => s.setTripSheetOpen)
  const enableTripMode = useFinanceStore((s) => s.enableTripMode)

  const [name, setName] = useState('Goa Trip')
  const [destination, setDestination] = useState('Goa')
  const [dailyLimit, setDailyLimit] = useState<number | string>(3500)
  const [autoRestore, setAutoRestore] = useState(true)
  const [range, setRange] = useState<[Date | null, Date | null]>([
    dayjs().toDate(),
    dayjs().add(4, 'day').toDate(),
  ])

  const days =
    range[0] && range[1]
      ? Math.max(dayjs(range[1]).diff(dayjs(range[0]), 'day') + 1, 1)
      : 0
  const total = Number(dailyLimit || 0) * days

  const enable = () => {
    if (!range[0] || !range[1] || !Number(dailyLimit)) return
    enableTripMode({
      tripName: name.trim() || 'Trip',
      destination: destination.trim() || undefined,
      startDate: dayjs(range[0]).startOf('day').toISOString(),
      endDate: dayjs(range[1]).endOf('day').toISOString(),
      dailyLimit: Number(dailyLimit),
      totalTripBudget: total,
      autoRestore,
      funding: 'both',
    })
    notifications.show({
      title: 'Trip Mode on',
      message: `${name} · ${formatINR(Number(dailyLimit))}/day`,
      color: 'accent',
    })
  }

  return (
    <IOSSheet opened={opened} onClose={() => setOpen(false)} title="Trip Mode">
      <Stack gap="md">
        <div className={styles.hero}>
          <div className={styles.heroGlow} />
          <IconTile icon={<IconPlane size={22} stroke={1.6} />} tone="blue" size="lg" />
          <Text className={styles.heroTitle}>{name || 'Your trip'}</Text>
          <Text size="sm" c="dimmed">
            {destination || 'Destination'}
            {days ? ` · ${days} day${days === 1 ? '' : 's'}` : ''}
          </Text>
        </div>

        <GlassCard variant="panel" padding="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700} mb={4}>
            Daily allowance
          </Text>
          <Text className={`${styles.bigAmount} tabular-nums`}>
            {formatINR(Number(dailyLimit) || 0)}
          </Text>
          <Text size="sm" c="dimmed" mt={4}>
            Total trip budget{' '}
            <strong className="tabular-nums">{formatINR(total)}</strong>
          </Text>
        </GlassCard>

        <TextInput
          label="Trip name"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          classNames={{ input: styles.input }}
        />
        <TextInput
          label="Destination"
          value={destination}
          onChange={(e) => setDestination(e.currentTarget.value)}
          classNames={{ input: styles.input }}
        />
        <DatePickerInput
          type="range"
          label="Dates"
          value={range}
          onChange={(v) =>
            setRange([v[0] ? new Date(v[0]) : null, v[1] ? new Date(v[1]) : null])
          }
          classNames={{ input: styles.input }}
        />
        <NumberInput
          label="Daily limit"
          value={dailyLimit}
          onChange={setDailyLimit}
          thousandSeparator=","
          prefix="₹"
          min={0}
          classNames={{ input: styles.input }}
        />

        <GlassCard variant="panel" padding="md">
          <Switch
            label="Auto-restore limit after trip"
            description="Reverts to your previous daily allowance when the trip ends."
            checked={autoRestore}
            onChange={(e) => setAutoRestore(e.currentTarget.checked)}
          />
        </GlassCard>

        <Button className={styles.cta} size="md" radius="xl" fullWidth onClick={enable}>
          Enable Trip Mode
        </Button>
      </Stack>
    </IOSSheet>
  )
}
