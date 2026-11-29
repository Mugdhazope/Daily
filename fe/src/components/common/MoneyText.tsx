import { Text, type TextProps } from '@mantine/core'
import { formatINR, formatSignedINR } from '../../utils/currency'
import styles from './MoneyText.module.css'

interface MoneyTextProps extends TextProps {
  amount: number
  signed?: boolean
  type?: 'income' | 'expense'
  emphasize?: boolean
}

export function MoneyText({
  amount,
  signed = false,
  type = 'expense',
  emphasize = false,
  className,
  ...props
}: MoneyTextProps) {
  const value = signed ? formatSignedINR(amount, type) : formatINR(amount)
  return (
    <Text
      {...props}
      className={`${styles.money} tabular-nums ${emphasize ? styles.emphasize : ''} ${className ?? ''}`}
      data-type={type}
      data-signed={signed || undefined}
    >
      {value}
    </Text>
  )
}
