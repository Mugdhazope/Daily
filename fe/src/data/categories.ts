import type { Category } from '../types'

export const categories: Category[] = [
  { id: 'food', name: 'Food', icon: 'food', spendingGroup: 'daily', color: '#D69B37' },
  { id: 'coffee', name: 'Coffee', icon: 'coffee', spendingGroup: 'daily', color: '#8B6914' },
  { id: 'travel', name: 'Travel', icon: 'travel', spendingGroup: 'daily', color: '#635BFF' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping', spendingGroup: 'lifestyle', color: '#D65C65' },
  { id: 'entertainment', name: 'Entertainment', icon: 'entertainment', spendingGroup: 'lifestyle', color: '#7C5CFC' },
  { id: 'lifestyle', name: 'Lifestyle', icon: 'lifestyle', spendingGroup: 'lifestyle', color: '#E07A5F' },
  { id: 'personal_care', name: 'Personal Care', icon: 'personal_care', spendingGroup: 'lifestyle', color: '#C77DFF' },
  { id: 'bills', name: 'Bills', icon: 'bills', spendingGroup: 'fixed', color: '#169B72' },
  { id: 'income', name: 'Income', icon: 'income', spendingGroup: 'fixed', color: '#169B72' },
  { id: 'other', name: 'Other', icon: 'other', spendingGroup: 'daily', color: '#858B98' },
]

export const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<
  string,
  Category
>
