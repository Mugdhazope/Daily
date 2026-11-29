import { ThemeIcon } from '@mantine/core'
import {
  IconBus,
  IconCash,
  IconCoffee,
  IconDeviceTv,
  IconDots,
  IconFileInvoice,
  IconMoodSmile,
  IconScissors,
  IconShoppingBag,
  IconToolsKitchen2,
} from '@tabler/icons-react'
import type { CategoryIconKey } from '../../types'

const iconMap: Record<CategoryIconKey, typeof IconCash> = {
  food: IconToolsKitchen2,
  travel: IconBus,
  shopping: IconShoppingBag,
  entertainment: IconDeviceTv,
  lifestyle: IconMoodSmile,
  bills: IconFileInvoice,
  coffee: IconCoffee,
  personal_care: IconScissors,
  income: IconCash,
  other: IconDots,
}

interface CategoryIconProps {
  icon: CategoryIconKey
  color?: string
  size?: number
}

export function CategoryIcon({ icon, color = '#635BFF', size = 34 }: CategoryIconProps) {
  const Icon = iconMap[icon] ?? IconDots
  return (
    <ThemeIcon
      size={size}
      radius="md"
      variant="light"
      color="gray"
      style={{
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
        color,
        border: '1px solid var(--daily-border)',
      }}
    >
      <Icon size={Math.round(size * 0.48)} stroke={1.6} />
    </ThemeIcon>
  )
}
