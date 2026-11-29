import {
  Button,
  Group,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { DateTimePicker } from '@mantine/dates'
import { notifications } from '@mantine/notifications'
import { useMemo, useState } from 'react'
import { CategoryIcon } from '../../components/common/CategoryIcon'
import { IOSSheet } from '../../components/common/IOSSheet'
import { categories } from '../../data/categories'
import { useFinanceStore } from '../../store/financeStore'
import type { PaymentMethod, SpendingGroup } from '../../types'
import { dayjs } from '../../utils/dates'
import { parseNaturalLanguageExpense } from '../../utils/nlExpenseParser'
import styles from './AddExpenseSheet.module.css'

const quickCategories = [
  'food',
  'travel',
  'shopping',
  'entertainment',
  'lifestyle',
  'bills',
  'other',
] as const

const paymentOptions = [
  { value: 'upi', label: 'UPI' },
  { value: 'phonepe', label: 'PhonePe' },
  { value: 'gpay', label: 'Google Pay' },
  { value: 'debit', label: 'Debit card' },
  { value: 'cash', label: 'Cash' },
]

function ExpenseForm({ onClose }: { onClose: () => void }) {
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const [amount, setAmount] = useState('')
  const [merchant, setMerchant] = useState('')
  const [categoryId, setCategoryId] = useState('food')
  const [spendingGroup, setSpendingGroup] = useState<SpendingGroup>('daily')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi')
  const [datetime, setDatetime] = useState<Date | null>(new Date())
  const [notes, setNotes] = useState('')
  const [nl, setNl] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId),
    [categoryId],
  )

  const applyNl = () => {
    const parsed = parseNaturalLanguageExpense(nl)
    if (parsed.amount) setAmount(String(parsed.amount))
    if (parsed.merchant) setMerchant(parsed.merchant)
    setCategoryId(parsed.categoryId)
    setSpendingGroup(parsed.spendingGroup)
    setPaymentMethod(parsed.paymentMethod)
    notifications.show({
      title: 'Parsed expense',
      message: 'Review the fields below, then save.',
      color: 'accent',
    })
  }

  const onCategoryPick = (id: string) => {
    setCategoryId(id)
    const cat = categories.find((c) => c.id === id)
    if (cat) setSpendingGroup(cat.spendingGroup)
  }

  const submit = () => {
    const nextErrors: Record<string, string> = {}
    const parsedAmount = Number(amount)
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Enter a valid amount'
    }
    if (!merchant.trim()) nextErrors.merchant = 'Enter a merchant or description'
    if (!datetime) nextErrors.datetime = 'Pick a date and time'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const result = addTransaction({
      merchant: merchant.trim(),
      amount: parsedAmount,
      type: 'expense',
      categoryId,
      spendingGroup,
      paymentMethod,
      datetime: dayjs(datetime).toISOString(),
      notes: notes.trim() || undefined,
      source: 'manual',
    })

    if (!result.ok) {
      notifications.show({ title: 'Could not save', message: result.reason, color: 'danger' })
      return
    }

    notifications.show({
      title: 'Expense added',
      message: `${merchant} · ₹${parsedAmount.toLocaleString('en-IN')}`,
      color: 'success',
    })
    onClose()
    setAmount('')
    setMerchant('')
    setNotes('')
    setNl('')
  }

  return (
    <Stack gap="md">
      <TextInput
        label="Quick entry"
        placeholder='e.g. "I spent ₹450 on lunch at a restaurant"'
        value={nl}
        onChange={(e) => setNl(e.currentTarget.value)}
        rightSectionWidth={72}
        rightSection={
          <Button size="compact-xs" variant="subtle" onClick={applyNl} disabled={!nl.trim()}>
            Parse
          </Button>
        }
      />

      <TextInput
        label="Amount"
        placeholder="0"
        value={amount}
        onChange={(e) => setAmount(e.currentTarget.value.replace(/[^\d.]/g, ''))}
        error={errors.amount}
        size="lg"
        leftSection={<Text c="dimmed">₹</Text>}
        classNames={{ input: styles.amountInput }}
        autoFocus
      />

      <TextInput
        label="Merchant or description"
        placeholder="Uber, Lunch, Salon…"
        value={merchant}
        onChange={(e) => setMerchant(e.currentTarget.value)}
        error={errors.merchant}
      />

      <div>
        <Text size="sm" fw={500} mb={8}>
          Category
        </Text>
        <div className={styles.quickGrid}>
          {quickCategories.map((id) => {
            const cat = categories.find((c) => c.id === id)!
            const active = categoryId === id
            return (
              <UnstyledButton
                key={id}
                className={`${styles.quickItem} ${active ? styles.quickItemActive : ''}`}
                onClick={() => onCategoryPick(id)}
              >
                <CategoryIcon icon={cat.icon} color={cat.color} size={30} />
                <Text size="xs">{cat.name}</Text>
              </UnstyledButton>
            )
          })}
        </div>
      </div>

      <SegmentedControl
        fullWidth
        value={spendingGroup}
        onChange={(v) => setSpendingGroup(v as SpendingGroup)}
        data={[
          { label: 'Daily', value: 'daily' },
          { label: 'Lifestyle', value: 'lifestyle' },
          { label: 'Fixed', value: 'fixed' },
        ]}
      />

      <Group grow align="flex-start">
        <Select
          label="Payment method"
          data={paymentOptions}
          value={paymentMethod}
          onChange={(v) => setPaymentMethod((v as PaymentMethod) ?? 'upi')}
        />
        <DateTimePicker
          label="Date & time"
          value={datetime}
          onChange={(v) => setDatetime(v ? new Date(v) : null)}
          error={errors.datetime}
        />
      </Group>

      <Textarea
        label="Notes"
        placeholder="Optional"
        minRows={2}
        value={notes}
        onChange={(e) => setNotes(e.currentTarget.value)}
      />

      <Text size="xs" c="dimmed">
        Spending type follows {selectedCategory?.name ?? 'category'} by default — override above if
        needed.
      </Text>

      <Button size="md" radius="xl" fullWidth onClick={submit}>
        Save expense
      </Button>
    </Stack>
  )
}

export function AddExpenseSheet() {
  const opened = useFinanceStore((s) => s.addExpenseOpen)
  const setOpen = useFinanceStore((s) => s.setAddExpenseOpen)
  const onClose = () => setOpen(false)

  return (
    <IOSSheet opened={opened} onClose={onClose} title="Add expense">
      <ExpenseForm onClose={onClose} />
    </IOSSheet>
  )
}
