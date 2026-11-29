import { Button, Group, Select, Stack, Text, Textarea, TextInput } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useEffect, useState } from 'react'
import { categories } from '../../data/categories'
import { useFinanceStore } from '../../store/financeStore'
import type { Transaction } from '../../types'
import { formatShortDate, formatTime } from '../../utils/dates'
import { IOSSheet } from '../common/IOSSheet'
import { MoneyText } from '../common/MoneyText'
import { paymentMethodLabel } from '../common/PaymentMethodLabel'

interface TransactionDetailSheetProps {
  transaction: Transaction | null
  opened: boolean
  onClose: () => void
}

export function TransactionDetailSheet({
  transaction,
  opened,
  onClose,
}: TransactionDetailSheetProps) {
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)
  const setIgnored = useFinanceStore((s) => s.setIgnored)
  const banks = useFinanceStore((s) => s.banks)

  const [categoryId, setCategoryId] = useState('')
  const [notes, setNotes] = useState('')
  const [merchant, setMerchant] = useState('')
  const [amount, setAmount] = useState('')

  useEffect(() => {
    if (transaction) {
      setCategoryId(transaction.categoryId)
      setNotes(transaction.notes ?? '')
      setMerchant(transaction.merchant)
      setAmount(String(transaction.amount))
    }
  }, [transaction])

  if (!transaction) return null

  const bank = banks.find((b) => b.id === transaction.bankAccountId)

  const save = () => {
    const parsed = Number(amount)
    updateTransaction(transaction.id, {
      categoryId,
      notes: notes.trim() || undefined,
      merchant: merchant.trim() || transaction.merchant,
      amount: parsed > 0 ? parsed : transaction.amount,
      spendingGroup: categories.find((c) => c.id === categoryId)?.spendingGroup,
    })
    notifications.show({ title: 'Updated', message: 'Transaction saved.', color: 'success' })
    onClose()
  }

  return (
    <IOSSheet opened={opened} onClose={onClose} title="Transaction">
      <Stack gap="md">
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Amount
          </Text>
          <MoneyText amount={Number(amount) || transaction.amount} signed type={transaction.type} emphasize />
        </div>

        <TextInput
          label="Amount"
          value={amount}
          onChange={(e) => setAmount(e.currentTarget.value.replace(/[^\d.]/g, ''))}
          leftSection={<Text c="dimmed">₹</Text>}
        />
        <TextInput
          label="Merchant"
          value={merchant}
          onChange={(e) => setMerchant(e.currentTarget.value)}
        />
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

        <Text size="sm" c="dimmed">
          {bank ? `${bank.bankName} ${bank.maskedNumber}` : 'Manual entry'} · {transaction.source}
        </Text>

        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          minRows={2}
        />

        <Group justify="space-between" mt="xs">
          <Group gap="xs">
            <Button
              variant="subtle"
              color="gray"
              onClick={() => {
                setIgnored(transaction.id, !transaction.ignored)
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
                onClose()
              }}
            >
              Delete
            </Button>
          </Group>
          <Button radius="xl" onClick={save}>
            Save
          </Button>
        </Group>
      </Stack>
    </IOSSheet>
  )
}
