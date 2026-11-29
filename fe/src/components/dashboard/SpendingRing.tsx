import { useReducedMotion } from '@mantine/hooks'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useId } from 'react'
import { formatINR } from '../../utils/currency'
import styles from './SpendingRing.module.css'

interface SpendingRingProps {
  spent: number
  limit: number
  size?: number
}

export function SpendingRing({ spent, limit, size = 300 }: SpendingRingProps) {
  const reduced = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const stroke = 24
  const glowStroke = 6
  const radius = (size - stroke - 12) / 2
  const glowRadius = radius + stroke / 2 + 4
  const circumference = 2 * Math.PI * radius
  const ratio = limit > 0 ? Math.min(spent / limit, 1.12) : 0
  const progress = Math.min(ratio, 1)
  const exceeded = spent > limit

  const mv = useMotionValue(0)
  const dashOffset = useTransform(mv, (v) => circumference * (1 - v))

  useEffect(() => {
    if (reduced) {
      mv.set(progress)
      return
    }
    const controls = animate(mv, progress, { duration: 1.05, ease: [0.22, 1, 0.36, 1] })
    return () => controls.stop()
  }, [progress, mv, reduced])

  const gradId = `spendGrad-${uid}`
  const dangerId = `spendDanger-${uid}`
  const glowId = `spendGlow-${uid}`

  return (
    <div className={styles.wrap} style={{ width: size, height: size }}>
      <div className={styles.halo} />
      <svg width={size} height={size} className={styles.svg} aria-hidden>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C4B5FD" />
            <stop offset="35%" stopColor="#A78BFA" />
            <stop offset="65%" stopColor="#78B8FF" />
            <stop offset="100%" stopColor="#55DDA0" />
          </linearGradient>
          <linearGradient id={dangerId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF8A80" />
            <stop offset="100%" stopColor="#F5A524" />
          </linearGradient>
          <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer soft glow arc track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={glowRadius}
          fill="none"
          stroke="rgba(167,139,250,0.12)"
          strokeWidth={glowStroke}
        />

        {/* Thick track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--daily-ring-track)"
          strokeWidth={stroke}
          strokeLinecap="round"
        />

        {/* Inner depth ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - stroke / 2 - 2}
          fill="none"
          stroke="rgba(255,255,255,0.04)"
          strokeWidth={2}
        />

        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={exceeded ? `url(#${dangerId})` : `url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset: dashOffset }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          filter={`url(#${glowId})`}
        />
      </svg>
      <div className={styles.center}>
        <span className={styles.label}>Today&apos;s Spend</span>
        <span className={`${styles.amount} tabular-nums`}>{formatINR(spent)}</span>
        <span className={styles.of}>of {formatINR(limit)}</span>
      </div>
    </div>
  )
}
