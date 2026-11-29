import { MantineProvider } from '@mantine/core'
import { DatesProvider } from '@mantine/dates'
import { Notifications } from '@mantine/notifications'
import { createRootRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { AppShellLayout } from '../components/layout/AppShellLayout'
import { useFinanceStore } from '../store/financeStore'
import { theme } from '../theme'

import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/notifications/styles.css'
import '../styles/global.css'

function RootComponent() {
  const colorScheme = useFinanceStore((s) => s.colorScheme)
  const hydrated = useFinanceStore((s) => s.hydrated)
  const setHydrated = useFinanceStore((s) => s.setHydrated)

  useEffect(() => {
    document.documentElement.setAttribute('data-mantine-color-scheme', colorScheme)
  }, [colorScheme])

  useEffect(() => {
    // Persist may finish before the listener attaches on a cold start.
    const unsub = useFinanceStore.persist.onFinishHydration(() => setHydrated(true))
    if (useFinanceStore.persist.hasHydrated()) setHydrated(true)
    return unsub
  }, [setHydrated])

  return (
    <MantineProvider theme={theme} forceColorScheme={colorScheme} defaultColorScheme="light">
      <DatesProvider settings={{ consistentWeeks: true }}>
        <Notifications position="top-center" zIndex={4000} />
        {hydrated ? <AppShellLayout /> : null}
      </DatesProvider>
    </MantineProvider>
  )
}

export const Route = createRootRoute({
  component: RootComponent,
})
