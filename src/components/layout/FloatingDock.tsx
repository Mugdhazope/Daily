import {
  IconChartPie2,
  IconHome2,
  IconReceipt2,
  IconWallet,
} from '@tabler/icons-react'
import { Link, useRouterState } from '@tanstack/react-router'
import styles from './FloatingDock.module.css'

const items = [
  { to: '/', label: 'Today', icon: IconHome2 },
  { to: '/transactions', label: 'Activity', icon: IconReceipt2 },
  { to: '/budgets', label: 'Budgets', icon: IconChartPie2 },
  { to: '/accounts', label: 'Accounts', icon: IconWallet },
] as const

export function FloatingDock() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const isActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)

  return (
    <nav className={styles.dock} aria-label="Primary">
      {items.map((item) => {
        const Icon = item.icon
        const active = isActive(item.to)
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`${styles.item} ${active ? styles.active : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <span className={styles.iconWrap}>
              <Icon size={22} stroke={active ? 2 : 1.6} />
            </span>
            <span className={styles.label}>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
