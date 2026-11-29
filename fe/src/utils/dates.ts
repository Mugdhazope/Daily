import dayjs, { type Dayjs } from 'dayjs'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(isSameOrBefore)
dayjs.extend(isSameOrAfter)
dayjs.extend(relativeTime)

export { dayjs }
export type { Dayjs }

export function greetingForNow(now = dayjs()): string {
  const hour = now.hour()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatShortDate(iso: string): string {
  return dayjs(iso).format('D MMM YYYY')
}

export function formatTime(iso: string): string {
  return dayjs(iso).format('h:mm A')
}

export function formatRelativeDayLabel(iso: string, now = dayjs()): string {
  const d = dayjs(iso).startOf('day')
  if (d.isSame(now, 'day')) return 'Today'
  if (d.isSame(now.subtract(1, 'day'), 'day')) return 'Yesterday'
  return d.format('ddd, D MMM')
}

export function isSameDay(iso: string, compare: Dayjs = dayjs()): boolean {
  return dayjs(iso).isSame(compare, 'day')
}

export function startOfMonth(compare = dayjs()) {
  return compare.startOf('month')
}

export function daysElapsedInMonth(compare = dayjs()): number {
  return compare.date()
}
