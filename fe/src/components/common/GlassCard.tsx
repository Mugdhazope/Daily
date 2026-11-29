import type { CSSProperties, ReactNode } from 'react'
import styles from './GlassCard.module.css'

export type GlassVariant = 'default' | 'elevated' | 'accent' | 'tile' | 'panel'

interface GlassCardProps {
  children: ReactNode
  className?: string
  padding?: 'sm' | 'md' | 'lg'
  variant?: GlassVariant
  interactive?: boolean
  onClick?: () => void
  style?: CSSProperties
}

export function GlassCard({
  children,
  className,
  padding = 'md',
  variant = 'default',
  interactive = false,
  onClick,
  style,
}: GlassCardProps) {
  const classes = `${styles.card} ${styles[variant]} ${styles[padding]} ${
    interactive || onClick ? styles.interactive : ''
  } ${className ?? ''}`

  if (onClick || interactive) {
    return (
      <button type="button" className={classes} onClick={onClick} style={style}>
        {children}
      </button>
    )
  }

  return (
    <div className={classes} style={style}>
      {children}
    </div>
  )
}
