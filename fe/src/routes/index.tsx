import { Avatar, Group, Menu, Stack, Text, UnstyledButton } from '@mantine/core'
import {
  IconBell,
  IconCalendarEvent,
  IconMoon,
  IconPlane,
  IconSettings,
  IconSun,
  IconTrendingUp,
} from '@tabler/icons-react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useMemo } from 'react'
import { GlassCard } from '../components/common/GlassCard'
import { IconTile } from '../components/common/IconTile'
import { CarryForwardPill } from '../components/dashboard/CarryForwardPill'
import { MonthlyProgressCard } from '../components/dashboard/MonthlyProgressCard'
import { SavingsCard } from '../components/dashboard/SavingsCard'
import { SpendingRing } from '../components/dashboard/SpendingRing'
import { useFinanceStore } from '../store/financeStore'
import { formatINR } from '../utils/currency'
import { computeDailyAllowance, computeMonthlySnapshot } from '../utils/dailyAllowance'
import { dayjs, greetingForNow } from '../utils/dates'
import {
  computeWeeklySavings,
  getEffectiveDailyLimit,
} from '../utils/spendingLimits'
import styles from './index.module.css'

export const Route = createFileRoute('/')({
  component: TodayPage,
})

function TodayPage() {
  const transactions = useFinanceStore((s) => s.transactions)
  const budget = useFinanceStore((s) => s.budget)
  const profile = useFinanceStore((s) => s.profile)
  const limitHistory = useFinanceStore((s) => s.limitHistory)
  const setLimitSheetOpen = useFinanceStore((s) => s.setLimitSheetOpen)
  const setTripSheetOpen = useFinanceStore((s) => s.setTripSheetOpen)
  const endTripIfExpired = useFinanceStore((s) => s.endTripIfExpired)

  useEffect(() => {
    endTripIfExpired()
  }, [endTripIfExpired])

  const effectiveLimit = useMemo(
    () => getEffectiveDailyLimit(limitHistory, budget.dailyAllowance),
    [limitHistory, budget.dailyAllowance],
  )

  const daily = useMemo(
    () =>
      computeDailyAllowance(transactions, {
        ...budget,
        dailyAllowance: effectiveLimit,
      }),
    [transactions, budget, effectiveLimit],
  )

  const monthly = useMemo(
    () => computeMonthlySnapshot(transactions, budget),
    [transactions, budget],
  )

  const weekSavings = useMemo(
    () => computeWeeklySavings(transactions, effectiveLimit),
    [transactions, effectiveLimit],
  )

  const leftBase = Math.max(effectiveLimit - daily.spentToday, 0)
  const isDay = dayjs().hour() < 17
  const GreetingIcon = isDay ? IconSun : IconMoon

  return (
    <Stack gap="md" className={styles.page}>
      <header className={styles.header}>
        <div className={styles.greetingRow}>
          <Text className={styles.greeting}>
            {greetingForNow()}, {profile.name}
          </Text>
          <GreetingIcon size={18} stroke={1.6} className={styles.greetingIcon} />
        </div>
        <Group gap={8} hiddenFrom="md">
          <Menu withinPortal>
            <Menu.Target>
              <UnstyledButton aria-label="Notifications" className={styles.iconBtn}>
                <IconBell size={18} stroke={1.5} />
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item>Daily summary ready</Menu.Item>
              <Menu.Item>ICICI sync delayed</Menu.Item>
            </Menu.Dropdown>
          </Menu>
          <Menu withinPortal>
            <Menu.Target>
              <UnstyledButton>
                <Avatar radius="xl" size={34} color="accent">
                  {profile.avatarInitials}
                </Avatar>
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item component={Link} to="/settings" leftSection={<IconSettings size={14} />}>
                Settings
              </Menu.Item>
              <Menu.Item component={Link} to="/accounts">
                Accounts
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </header>

      <div className={styles.ringBlock}>
        <SpendingRing spent={daily.spentToday} limit={effectiveLimit} />
        <Text className={`${styles.left} tabular-nums`}>
          {daily.spentToday > effectiveLimit
            ? `${formatINR(daily.spentToday - effectiveLimit)} over today`
            : `${formatINR(leftBase)} left today`}
        </Text>
        <CarryForwardPill amount={Math.max(daily.rolledIn, 0)} />
      </div>

      <SavingsCard amount={weekSavings} />

      <div className={styles.actions}>
        <GlassCard
          variant="tile"
          interactive
          padding="sm"
          className={styles.action}
          onClick={() => setLimitSheetOpen(true, 'daily')}
        >
          <IconTile icon={<IconTrendingUp size={18} stroke={1.7} />} tone="violet" />
          <span>Boost Limit</span>
        </GlassCard>
        <GlassCard
          variant="tile"
          interactive
          padding="sm"
          className={styles.action}
          onClick={() => setTripSheetOpen(true)}
        >
          <IconTile icon={<IconPlane size={18} stroke={1.7} />} tone="blue" />
          <span>Trip Mode</span>
        </GlassCard>
        <GlassCard
          variant="tile"
          interactive
          padding="sm"
          className={styles.action}
          onClick={() => setLimitSheetOpen(true, 'monthly')}
        >
          <IconTile icon={<IconCalendarEvent size={18} stroke={1.7} />} tone="amber" />
          <span>Plan Ahead</span>
        </GlassCard>
      </div>

      <MonthlyProgressCard spent={monthly.totalSpent} budget={monthly.monthlyAllowance} />
    </Stack>
  )
}
