import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/settings/banks')({
  beforeLoad: () => {
    throw redirect({ to: '/accounts' })
  },
})
