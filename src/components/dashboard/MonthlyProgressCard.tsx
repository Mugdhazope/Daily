import { motion } from 'motion/react'
import { formatINR, formatPercent } from '../../utils/currency'
import { GlassCard } from '../common/GlassCard'
import styles from './MonthlyProgressCard.module.css'

interface MonthlyProgressCardProps {
  spent: number
  budget: number
}

export function MonthlyProgressCard({ spent, budget }: MonthlyProgressCardProps) {
  const pct = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0
  return (
    <GlassCard variant="elevated" padding="md">
      <div className={styles.header}>
        <span className={styles.title}>This Month</span>
        <span className={`${styles.pct} tabular-nums`}>{formatPercent(pct, 0)}</span>
      </div>
      <p className={`${styles.values} tabular-nums`}>
        {formatINR(spent)} <span>of {formatINR(budget)}</span>
      </p>
      <div className={styles.track}>
        <motion.div
          className={styles.fill}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </GlassCard>
  )
}
