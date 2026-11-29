import { formatINR } from '../../utils/currency'
import styles from './CarryForwardPill.module.css'

interface CarryForwardPillProps {
  amount: number
}

export function CarryForwardPill({ amount }: CarryForwardPillProps) {
  if (amount <= 0) return null
  return (
    <span className={styles.pill}>
      + {formatINR(amount)} carry over
    </span>
  )
}
