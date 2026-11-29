import { Group, Stack, Text, UnstyledButton } from '@mantine/core'
import { useFinanceStore } from '../../store/financeStore'
import type { Transaction } from '../../types'
import { formatTime } from '../../utils/dates'
import { CategoryIcon } from '../common/CategoryIcon'
import { MoneyText } from '../common/MoneyText'
import { paymentMethodLabel } from '../common/PaymentMethodLabel'
import styles from './TransactionRow.module.css'

interface TransactionRowProps {
  transaction: Transaction
  onClick?: () => void
  showPayment?: boolean
}

export function TransactionRow({
  transaction,
  onClick,
  showPayment = false,
}: TransactionRowProps) {
  const category = useFinanceStore((s) =>
    s.categories.find((c) => c.id === transaction.categoryId),
  )
  const meta = [
    category?.name,
    showPayment ? paymentMethodLabel(transaction.paymentMethod) : formatTime(transaction.datetime),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <UnstyledButton className={styles.row} onClick={onClick}>
      <Group gap="sm" wrap="nowrap" justify="space-between">
        <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
          <CategoryIcon icon={category?.icon ?? 'other'} color={category?.color} />
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Text fw={550} size="sm" truncate>
              {transaction.merchant}
            </Text>
            <Text size="xs" c="dimmed" truncate>
              {meta}
              {transaction.ignored ? ' · Ignored' : ''}
              {transaction.duplicateOf ? ' · Duplicate' : ''}
            </Text>
          </Stack>
        </Group>
        <MoneyText
          amount={transaction.amount}
          signed
          type={transaction.type}
          fw={600}
          size="sm"
          style={{ flexShrink: 0 }}
        />
      </Group>
    </UnstyledButton>
  )
}
