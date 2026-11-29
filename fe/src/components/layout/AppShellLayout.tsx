import { Avatar, Group, Menu, UnstyledButton } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import {
  IconBell,
  IconChartPie2,
  IconHome2,
  IconPlus,
  IconReceipt2,
  IconSettings,
  IconWallet,
} from '@tabler/icons-react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { AddExpenseSheet } from '../../features/add-expense/AddExpenseSheet'
import { SpendingLimitSheet } from '../../features/limits/SpendingLimitSheet'
import { TripModeSheet } from '../../features/limits/TripModeSheet'
import { useFinanceStore } from '../../store/financeStore'
import { FloatingDock } from './FloatingDock'
import styles from './AppShellLayout.module.css'

const navItems = [
  { to: '/', label: 'Today', icon: IconHome2 },
  { to: '/transactions', label: 'Activity', icon: IconReceipt2 },
  { to: '/budgets', label: 'Budgets', icon: IconChartPie2 },
  { to: '/accounts', label: 'Accounts', icon: IconWallet },
] as const

export function AppShellLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isDesktop = useMediaQuery('(min-width: 62em)')
  const profile = useFinanceStore((s) => s.profile)
  const setAddExpenseOpen = useFinanceStore((s) => s.setAddExpenseOpen)
  const [notifOpened, notifHandlers] = useDisclosure(false)

  const isActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)

  return (
    <>
      <div className={styles.shell}>
        {isDesktop ? (
          <aside className={styles.sidebar}>
            <div className={styles.brand}>Daily</div>
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`${styles.sideItem} ${isActive(item.to) ? styles.sideActive : ''}`}
                >
                  <Icon size={18} stroke={1.6} />
                  {item.label}
                </Link>
              )
            })}
            <Link to="/settings" className={styles.sideItem}>
              <IconSettings size={18} stroke={1.6} />
              Settings
            </Link>
          </aside>
        ) : null}

        <main className={styles.main}>
          <div className={styles.content}>
            {isDesktop ? (
              <Group justify="flex-end" mb="sm" gap="xs">
                <Menu opened={notifOpened} onChange={notifHandlers.toggle} withinPortal>
                  <Menu.Target>
                    <UnstyledButton aria-label="Notifications" className={styles.iconBtn}>
                      <IconBell size={18} stroke={1.5} />
                    </UnstyledButton>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>Notifications</Menu.Label>
                    <Menu.Item>Daily summary is ready</Menu.Item>
                    <Menu.Item>ICICI sync delayed</Menu.Item>
                  </Menu.Dropdown>
                </Menu>
                <Menu withinPortal>
                  <Menu.Target>
                    <UnstyledButton>
                      <Avatar radius="xl" size={32} color="accent">
                        {profile.avatarInitials}
                      </Avatar>
                    </UnstyledButton>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>{profile.name}</Menu.Label>
                    <Menu.Item component={Link} to="/settings">
                      Settings
                    </Menu.Item>
                    <Menu.Item component={Link} to="/accounts">
                      Accounts
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            ) : null}
            <Outlet />
          </div>
        </main>
      </div>

      <FloatingDock />

      <button
        type="button"
        className={styles.fab}
        aria-label="Add expense"
        onClick={() => setAddExpenseOpen(true)}
      >
        <IconPlus size={22} stroke={2} />
      </button>

      <AddExpenseSheet />
      <SpendingLimitSheet />
      <TripModeSheet />
    </>
  )
}
