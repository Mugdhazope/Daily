import type { ReactNode } from 'react'
import styles from './IconTile.module.css'

export type IconTileTone = 'violet' | 'blue' | 'amber' | 'mint'

interface IconTileProps {
  icon: ReactNode
  tone?: IconTileTone
  size?: 'sm' | 'md' | 'lg'
}

export function IconTile({ icon, tone = 'violet', size = 'md' }: IconTileProps) {
  return (
    <span className={`${styles.tile} ${styles[tone]} ${styles[size]}`} aria-hidden>
      {icon}
    </span>
  )
}
