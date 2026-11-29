import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { notifications } from '@mantine/notifications'
import { createFileRoute, Link } from '@tanstack/react-router'
import { GlassCard } from '../components/common/GlassCard'
import { BankConnectWizard } from '../features/bank-connect/BankConnectWizard'
import { useFinanceStore } from '../store/financeStore'
import type { BankConnectionStatus } from '../types'
import { dayjs } from '../utils/dates'
import styles from './accounts.module.css'

export const Route = createFileRoute('/accounts')({
  component: AccountsPage,
})

const statusColor: Record<BankConnectionStatus, string> = {
  not_connected: 'gray',
  connecting: 'accent',
  consent_pending: 'warning',
  connected: 'success',
  syncing: 'accent',
  sync_delayed: 'warning',
  expired: 'danger',
  error: 'danger',
}

const statusLabel: Record<BankConnectionStatus, string> = {
  not_connected: 'Not connected',
  connecting: 'Connecting',
  consent_pending: 'Consent pending',
  connected: 'Connected',
  syncing: 'Syncing',
  sync_delayed: 'Sync delayed',
  expired: 'Expired',
  error: 'Error',
}

function AccountsPage() {
  const banks = useFinanceStore((s) => s.banks)
  const syncBank = useFinanceStore((s) => s.syncBank)
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <Stack gap="md">
      <header>
        <Text className={styles.title}>Accounts</Text>
        <Text className={styles.subtitle}>
          Wallet-style bank connections via India&apos;s Account Aggregator (simulated).
        </Text>
      </header>

      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          {banks.length} linked
        </Text>
        <Button radius="xl" onClick={open}>
          Add bank
        </Button>
      </Group>

      {banks.map((bank) => (
        <GlassCard key={bank.id} variant="elevated" className={styles.wallet} padding="lg">
          <Group justify="space-between" align="flex-start" mb={10}>
            <div>
              <Text className={styles.bankName}>{bank.bankName}</Text>
              <Text size="sm" c="dimmed">
                {bank.accountType}
              </Text>
              <Text size="lg" fw={700} mt={8} className="tabular-nums">
                {bank.maskedNumber}
              </Text>
            </div>
            <Badge color={statusColor[bank.status]} variant="light" radius="xl">
              {statusLabel[bank.status]}
            </Badge>
          </Group>
          <Text size="xs" c="dimmed" mb={12}>
            Last synced {bank.lastSyncedAt ? dayjs(bank.lastSyncedAt).fromNow() : '—'}
          </Text>
          <Button
            size="xs"
            variant="light"
            radius="xl"
            loading={bank.status === 'syncing'}
            onClick={() => {
              syncBank(bank.id)
              notifications.show({
                message:
                  'Refresh started. Availability depends on the bank and AA provider.',
                color: 'accent',
              })
            }}
          >
            Refresh
          </Button>
        </GlassCard>
      ))}

      <GlassCard padding="md">
        <Text size="sm" c="dimmed" lh={1.5}>
          Manage theme, export, and privacy in{' '}
          <Link to="/settings" className={styles.link}>
            Settings
          </Link>
          .
        </Text>
      </GlassCard>

      <Modal opened={opened} onClose={close} title="Connect a bank" centered radius="xl">
        <BankConnectWizard onDone={close} />
      </Modal>
    </Stack>
  )
}
