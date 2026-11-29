import {
  Button,
  Group,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import {
  IconBuildingBank,
  IconChevronRight,
  IconDownload,
  IconInfoCircle,
  IconLock,
  IconPalette,
  IconUser,
  IconWallet,
} from '@tabler/icons-react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { GlassCard } from '../components/common/GlassCard'
import { IconTile } from '../components/common/IconTile'
import { useFinanceStore } from '../store/financeStore'
import styles from './settings.index.module.css'

export const Route = createFileRoute('/settings/')({
  component: SettingsPage,
})

function SettingsPage() {
  const profile = useFinanceStore((s) => s.profile)
  const notificationsPrefs = useFinanceStore((s) => s.notifications)
  const colorScheme = useFinanceStore((s) => s.colorScheme)
  const budget = useFinanceStore((s) => s.budget)
  const transactions = useFinanceStore((s) => s.transactions)
  const updateProfile = useFinanceStore((s) => s.updateProfile)
  const updateNotifications = useFinanceStore((s) => s.updateNotifications)
  const setColorScheme = useFinanceStore((s) => s.setColorScheme)

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(transactions, null, 2)], {
      type: 'application/json',
    })
    downloadBlob(blob, 'daily-transactions.json')
    notifications.show({ message: 'Exported JSON', color: 'success' })
  }

  const exportCsv = () => {
    const header =
      'id,merchant,amount,type,categoryId,spendingGroup,paymentMethod,datetime,source\n'
    const rows = transactions
      .map((tx) =>
        [
          tx.id,
          `"${tx.merchant.replace(/"/g, '""')}"`,
          tx.amount,
          tx.type,
          tx.categoryId,
          tx.spendingGroup,
          tx.paymentMethod,
          tx.datetime,
          tx.source,
        ].join(','),
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, 'daily-transactions.csv')
    notifications.show({ message: 'Exported CSV', color: 'success' })
  }

  return (
    <Stack gap="lg">
      <header>
        <Text className={styles.title}>Settings</Text>
        <Text className={styles.subtitle}>Manage Daily to match how you spend.</Text>
      </header>

      <section>
        <Text className={styles.section}>Profile</Text>
        <GlassCard variant="elevated" padding="md">
          <Group gap="sm" mb="md">
            <IconTile icon={<IconUser size={18} />} tone="violet" />
            <div>
              <Text fw={650}>{profile.name}</Text>
              <Text size="xs" c="dimmed">
                {profile.email}
              </Text>
            </div>
          </Group>
          <Stack gap="sm">
            <TextInput
              label="Name"
              value={profile.name}
              onChange={(e) => updateProfile({ name: e.currentTarget.value })}
              classNames={{ input: styles.input }}
            />
            <TextInput
              label="Email"
              value={profile.email}
              onChange={(e) => updateProfile({ email: e.currentTarget.value })}
              classNames={{ input: styles.input }}
            />
          </Stack>
        </GlassCard>
      </section>

      <section>
        <Text className={styles.section}>Appearance</Text>
        <GlassCard variant="elevated" padding="md">
          <Group gap="sm" mb="md">
            <IconTile icon={<IconPalette size={18} />} tone="blue" />
            <Text fw={650}>Theme</Text>
          </Group>
          <SegmentedControl
            fullWidth
            value={colorScheme}
            onChange={(v) => setColorScheme(v as 'light' | 'dark')}
            data={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
            ]}
          />
          <Text size="sm" c="dimmed" mt="md">
            Currency · INR (₹)
          </Text>
        </GlassCard>
      </section>

      <section>
        <Text className={styles.section}>Spending preferences</Text>
        <GlassCard variant="elevated" className={styles.listCard} padding="sm">
          <Link to="/budgets" search={{ tab: 'current' }} className={styles.linkRow}>
            <Group gap="sm">
              <IconTile icon={<IconWallet size={16} />} tone="mint" size="sm" />
              <div>
                <Text size="sm" fw={650}>
                  Daily & monthly allowance
                </Text>
                <Text size="xs" c="dimmed">
                  ₹{budget.dailyAllowance.toLocaleString('en-IN')}/day · rollover{' '}
                  {budget.rollover}
                </Text>
              </div>
            </Group>
            <IconChevronRight size={16} color="var(--daily-text-secondary)" />
          </Link>
          <Link to="/budgets" search={{ tab: 'history' }} className={styles.linkRow}>
            <div>
              <Text size="sm" fw={650}>
                Limit history & Trip Mode
              </Text>
              <Text size="xs" c="dimmed">
                Past boosts, trips, and restores
              </Text>
            </div>
            <IconChevronRight size={16} color="var(--daily-text-secondary)" />
          </Link>
          <Link to="/accounts" className={styles.linkRow}>
            <Group gap="sm">
              <IconTile icon={<IconBuildingBank size={16} />} tone="violet" size="sm" />
              <div>
                <Text size="sm" fw={650}>
                  Bank connections
                </Text>
                <Text size="xs" c="dimmed">
                  Account Aggregator (simulated)
                </Text>
              </div>
            </Group>
            <IconChevronRight size={16} color="var(--daily-text-secondary)" />
          </Link>
        </GlassCard>
      </section>

      <section>
        <Text className={styles.section}>Notifications</Text>
        <GlassCard variant="elevated" padding="md">
          <Stack gap="md">
            <Switch
              label="Daily summary"
              checked={notificationsPrefs.dailySummary}
              onChange={(e) => updateNotifications({ dailySummary: e.currentTarget.checked })}
            />
            <Switch
              label="Overspend alerts"
              checked={notificationsPrefs.overspendAlerts}
              onChange={(e) => updateNotifications({ overspendAlerts: e.currentTarget.checked })}
            />
            <Switch
              label="Bank sync updates"
              checked={notificationsPrefs.syncUpdates}
              onChange={(e) => updateNotifications({ syncUpdates: e.currentTarget.checked })}
            />
          </Stack>
        </GlassCard>
      </section>

      <section>
        <Text className={styles.section}>Privacy & data</Text>
        <GlassCard variant="elevated" padding="md">
          <Group gap="sm" mb="sm">
            <IconTile icon={<IconLock size={16} />} tone="amber" size="sm" />
            <Text size="sm" c="dimmed" lh={1.45}>
              Demo data stays in your browser. Future Django APIs will enforce AA consent scopes.
            </Text>
          </Group>
          <Group gap="sm" mt="md">
            <Button
              variant="light"
              radius="xl"
              leftSection={<IconDownload size={16} />}
              onClick={exportJson}
            >
              Export JSON
            </Button>
            <Button variant="light" radius="xl" onClick={exportCsv}>
              Export CSV
            </Button>
          </Group>
        </GlassCard>
      </section>

      <section>
        <Text className={styles.section}>About Daily</Text>
        <GlassCard variant="panel" padding="md">
          <Group gap="sm">
            <IconTile icon={<IconInfoCircle size={16} />} tone="blue" size="sm" />
            <div>
              <Text size="sm" fw={650}>
                Daily · Personal finance companion
              </Text>
              <Text size="xs" c="dimmed">
                Signed in locally as {profile.email}
              </Text>
            </div>
          </Group>
        </GlassCard>
      </section>
    </Stack>
  )
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
