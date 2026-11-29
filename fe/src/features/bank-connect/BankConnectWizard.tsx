import { Button, Group, Select, Stack, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useState } from 'react'
import { availableBanks } from '../../data/mockBanks'
import { useFinanceStore } from '../../store/financeStore'
import type { BankConnection } from '../../types'
import { dayjs } from '../../utils/dates'
import styles from './BankConnectWizard.module.css'

interface BankConnectWizardProps {
  onDone: () => void
}

type Step = 1 | 2 | 3 | 4 | 5

export function BankConnectWizard({ onDone }: BankConnectWizardProps) {
  const addBank = useFinanceStore((s) => s.addBank)
  const updateBank = useFinanceStore((s) => s.updateBank)
  const [step, setStep] = useState<Step>(1)
  const [bankId, setBankId] = useState<string | null>(null)
  const [duration, setDuration] = useState('180')
  const [pendingId, setPendingId] = useState<string | null>(null)

  const bankName = availableBanks.find((b) => b.id === bankId)?.name

  const startConsent = () => {
    if (!bankId || !bankName) return
    const id = `bank-${bankId}-${Date.now()}`
    const connection: BankConnection = {
      id,
      bankName,
      accountType: 'Savings account',
      maskedNumber: `•••• ${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'connecting',
    }
    addBank(connection)
    setPendingId(id)
    setStep(4)
    window.setTimeout(() => {
      updateBank(id, { status: 'consent_pending' })
      setStep(5)
      window.setTimeout(() => {
        updateBank(id, {
          status: 'connected',
          lastSyncedAt: dayjs().toISOString(),
          nextSyncAt: dayjs().add(6, 'hour').toISOString(),
        })
        notifications.show({
          title: 'Connected',
          message: `${bankName} linked via a simulated Account Aggregator journey. No real bank access occurred.`,
          color: 'success',
        })
        onDone()
      }, 1800)
    }, 1200)
  }

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        This is a simulated Account Aggregator consent flow for UI development. No real bank
        connection is created.
      </Text>

      {step === 1 ? (
        <>
          <Text fw={560}>1. Choose your bank</Text>
          <Select
            placeholder="Select bank"
            data={availableBanks.map((b) => ({ value: b.id, label: b.name }))}
            value={bankId}
            onChange={setBankId}
          />
          <Button disabled={!bankId} onClick={() => setStep(2)}>
            Continue
          </Button>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Text fw={560}>2. Review consent request</Text>
          <div className={styles.box}>
            <Text size="sm">
              Daily requests read-only access to deposit account transactions from{' '}
              <strong>{bankName}</strong> to categorise spending and update your daily allowance.
            </Text>
            <Text size="sm" c="dimmed" mt="sm">
              Purpose: Personal finance tracking · Data: Account summary & transactions
            </Text>
          </div>
          <Group>
            <Button variant="default" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button onClick={() => setStep(3)}>Agree & continue</Button>
          </Group>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Text fw={560}>3. Data-sharing duration</Text>
          <Select
            label="Consent validity"
            data={[
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
              { value: '180', label: '180 days' },
              { value: '365', label: '1 year' },
            ]}
            value={duration}
            onChange={(v) => setDuration(v ?? '180')}
          />
          <Group>
            <Button variant="default" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button onClick={startConsent}>Continue to AA journey</Button>
          </Group>
        </>
      ) : null}

      {step === 4 ? (
        <div className={styles.box}>
          <Text fw={560}>4. Redirecting…</Text>
          <Text size="sm" c="dimmed" mt={6}>
            Simulating redirect to the authorised Account Aggregator consent journey
            {pendingId ? ` (${pendingId.slice(-6)})` : ''}.
          </Text>
        </div>
      ) : null}

      {step === 5 ? (
        <div className={styles.box}>
          <Text fw={560}>5. Completing connection…</Text>
          <Text size="sm" c="dimmed" mt={6}>
            Consent pending → verifying return URL → marking account connected.
          </Text>
        </div>
      ) : null}
    </Stack>
  )
}
