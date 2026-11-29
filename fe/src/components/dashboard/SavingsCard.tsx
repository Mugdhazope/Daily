import { IconLeaf } from '@tabler/icons-react'
import { formatINR } from '../../utils/currency'
import { GlassCard } from '../common/GlassCard'
import { IconTile } from '../common/IconTile'
import styles from './SavingsCard.module.css'

interface SavingsCardProps {
  amount: number
}

export function SavingsCard({ amount }: SavingsCardProps) {
  const positive = amount >= 0
  return (
    <GlassCard variant="accent" className={styles.card} padding="md">
      <IconTile icon={<IconLeaf size={18} stroke={1.7} />} tone="mint" />
      <p className={styles.text}>
        {positive ? (
          <>
            You&apos;ve saved <strong className="tabular-nums">{formatINR(amount)}</strong> this
            week
          </>
        ) : (
          <>
            You&apos;re <strong className="tabular-nums">{formatINR(Math.abs(amount))}</strong>{' '}
            over your weekly pace
          </>
        )}
      </p>
    </GlassCard>
  )
}
