import {
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useEffect, useState } from 'react'
import { categories } from '../../data/categories'
import { useFinanceStore } from '../../store/financeStore'
import type { Transaction } from '../../types'
import { formatShortDate, formatTime } from '../../utils/dates'
import { paymentMethodLabel } from '../common/PaymentMethodLabel'
import { MoneyText } from '../common/MoneyText'

interface TransactionDetailModalProps {
  transaction: Transaction | null
  opened: boolean
  onClose: () => void
}

export function TransactionDetailModal({
  transaction,
  opened,
  onClose,
}: TransactionDetailModalProps) {
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)
  const setIgnored = useFinanceStore((s) => s.setIgnored)
  const banks = useFinanceStore((s) => s.banks)

  const [categoryId, setCategoryId] = useState('')
  const [notes, setNotes] = useState('')
  const [merchant, setMerchant] = useState('')

  useEffect(() => {
    if (transaction) {
      setCategoryId(transaction.categoryId)
      setNotes(transaction.notes ?? '')
      setMerchant(transaction.merchant)
    }
  }, [transaction])

  if (!transaction) return null

  const bank = banks.find((b) => b.id === transaction.bankAccountId)

  const save = () => {
    updateTransaction(transaction.id, {
      categoryId,
      notes: notes.trim() || undefined,
      merchant: merchant.trim() || transaction.merchant,
      spendingGroup: categories.find((c) => c.id === categoryId)?.spendingGroup,
    })
    notifications.show({ title: 'Updated', message: 'Transaction saved.', color: 'success' })
    onClose()
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Transaction details" centered radius="md">
      <Stack gap="md">
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" fw={500} style={{ letterSpacing: '0.06em' }}>
            Amount
          </Text>
          <MoneyText amount={transaction.amount} signed type={transaction.type} emphasize />
        </div>

        <TextInput label="Merchant" value={merchant} onChange={(e) => setMerchant(e.currentTarget.value)} />

        <Select
          label="Category"
          data={categories
            .filter((c) => c.id !== 'income')
            .map((c) => ({ value: c.id, label: c.name }))}
          value={categoryId}
          onChange={(v) => setCategoryId(v ?? categoryId)}
        />

        <Group grow>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              Date
            </Text>
            <Text size="sm">
              {formatShortDate(transaction.datetime)} · {formatTime(transaction.datetime)}
            </Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              Payment
            </Text>
            <Text size="sm">{paymentMethodLabel(transaction.paymentMethod)}</Text>
          </Stack>
        </Group>

        <Group grow>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              Account
            </Text>
            <Text size="sm">{bank ? `${bank.bankName} ${bank.maskedNumber}` : '—'}</Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              Source
            </Text>
            <Text size="sm" tt="capitalize">
              {transaction.source}
            </Text>
          </Stack>
        </Group>

        {transaction.externalRef ? (
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              Reference
            </Text>
            <Text size="sm" className="tabular-nums">
              {transaction.externalRef}
            </Text>
          </Stack>
        ) : null}

        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          minRows={2}
        />

        <Group justify="space-between" mt="sm">
          <Group gap="xs">
            <Button
              variant="subtle"
              color="gray"
              onClick={() => {
                setIgnored(transaction.id, !transaction.ignored)
                notifications.show({
                  message: transaction.ignored ? 'Included again' : 'Marked as ignored',
                  color: 'accent',
                })
                onClose()
              }}
            >
              {transaction.ignored ? 'Include' : 'Ignore'}
            </Button>
            <Button
              variant="subtle"
              color="danger"
              onClick={() => {
                deleteTransaction(transaction.id)
                notifications.show({ message: 'Transaction deleted', color: 'danger' })
                onClose()
              }}
            >
              Delete
            </Button>
          </Group>
          <Button onClick={save}>Save</Button>
        </Group>
      </Stack>
    </Modal>
  )
}
