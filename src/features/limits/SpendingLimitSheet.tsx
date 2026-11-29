import { Button, SegmentedControl, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { notifications } from '@mantine/notifications'
import { IconTrendingUp } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { IconTile } from '../../components/common/IconTile'
import { IOSSheet } from '../../components/common/IOSSheet'
import { useFinanceStore } from '../../store/financeStore'
import { dayjs } from '../../utils/dates'
import styles from './SpendingLimitSheet.module.css'

const presets = [2500, 3000, 3500]

export function SpendingLimitSheet() {
  const opened = useFinanceStore((s) => s.limitSheetOpen)
  const mode = useFinanceStore((s) => s.limitSheetMode)
  const setOpen = useFinanceStore((s) => s.setLimitSheetOpen)
  const budget = useFinanceStore((s) => s.budget)
  const applyLimitChange = useFinanceStore((s) => s.applyLimitChange)

  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>(mode)
  const [amount, setAmount] = useState(String(budget.dailyAllowance))
  const [duration, setDuration] = useState<'period' | 'until' | 'custom'>('until')
  const [reason, setReason] = useState('')
  const [range, setRange] = useState<[Date | null, Date | null]>([new Date(), null])

  useEffect(() => {
    if (opened) {
      setPeriod(mode)
      setAmount(String(budget.dailyAllowance))
    }
  }, [opened, mode, budget.dailyAllowance])

  const apply = () => {
    const dailyLimit = Number(amount)
    if (!dailyLimit || dailyLimit <= 0) return

    let endDate: string | null = null
    const startDate = dayjs().startOf('day').toISOString()
    if (duration === 'period') {
      endDate = dayjs()
        .add(period === 'weekly' ? 7 : period === 'monthly' ? 30 : 5, 'day')
        .toISOString()
    } else if (duration === 'custom' && range[1]) {
      endDate = dayjs(range[1]).endOf('day').toISOString()
    }

    applyLimitChange({
      dailyLimit,
      kind: 'boost',
      startDate,
      endDate,
      reason: reason.trim() || 'Limit boost',
      autoRestore: duration !== 'until',
    })
    notifications.show({
      title: 'Limit updated',
      message: `Daily limit set to ₹${dailyLimit.toLocaleString('en-IN')}`,
      color: 'accent',
    })
    setOpen(false)
  }

  return (
    <IOSSheet opened={opened} onClose={() => setOpen(false)} title="Adjust Spending Limit">
      <Stack gap="md">
        <div className={styles.headerRow}>
          <IconTile icon={<IconTrendingUp size={18} />} tone="violet" />
          <Text size="sm" c="dimmed">
            Temporarily or permanently raise your spending allowance.
          </Text>
        </div>

        <SegmentedControl
          fullWidth
          value={period}
          onChange={(v) => setPeriod(v as typeof period)}
          data={[
            { label: 'Daily', value: 'daily' },
            { label: 'Weekly', value: 'weekly' },
            { label: 'Monthly', value: 'monthly' },
          ]}
        />

        <div className={styles.amountBox}>
          <Text size="xs" c="dimmed" ta="center" tt="uppercase" fw={700}>
            New {period} limit
          </Text>
          <TextInput
            value={amount}
            onChange={(e) => setAmount(e.currentTarget.value.replace(/[^\d]/g, ''))}
            leftSection={<Text c="dimmed">₹</Text>}
            classNames={{ input: styles.amountInput }}
            variant="unstyled"
          />
        </div>

        <div className={styles.presets}>
          {presets.map((p) => (
            <UnstyledButton
              key={p}
              className={`${styles.preset} ${amount === String(p) ? styles.presetActive : ''}`}
              onClick={() => setAmount(String(p))}
            >
              ₹{p.toLocaleString('en-IN')}
            </UnstyledButton>
          ))}
        </div>

        <div>
          <Text size="sm" fw={700} mb={8}>
            Duration
          </Text>
          <Stack gap={8}>
            {(
              [
                ['period', 'For a specific period'],
                ['until', 'Until I change it'],
                ['custom', 'Custom dates'],
              ] as const
            ).map(([value, label]) => (
              <UnstyledButton
                key={value}
                className={`${styles.radio} ${duration === value ? styles.radioActive : ''}`}
                onClick={() => setDuration(value)}
              >
                <span className={styles.dot} />
                {label}
              </UnstyledButton>
            ))}
          </Stack>
          {duration === 'custom' ? (
            <DatePickerInput
              type="range"
              mt="sm"
              value={range}
              onChange={(v) =>
                setRange([v[0] ? new Date(v[0]) : null, v[1] ? new Date(v[1]) : null])
              }
              classNames={{ input: styles.field }}
            />
          ) : null}
        </div>

        <TextInput
          label="Reason"
          placeholder="Trip to Goa"
          value={reason}
          onChange={(e) => setReason(e.currentTarget.value)}
          classNames={{ input: styles.field }}
        />

        <Button className={styles.cta} size="md" radius="xl" onClick={apply} fullWidth>
          Apply Change
        </Button>
      </Stack>
    </IOSSheet>
  )
}
