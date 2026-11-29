import type { BudgetConfig, NotificationPrefs, UserProfile } from '../types'

export const seedBudget: BudgetConfig = {
  monthlyIncome: 120000,
  monthlyBudget: 65000,
  dailyAllowance: 2000,
  lifestyleAllowance: 15000,
  fixedAllocation: 35000,
  rollover: 'capped',
  rolloverCap: 5000,
}

export const seedProfile: UserProfile = {
  name: 'Mugdha',
  email: 'mugdha@example.com',
  avatarInitials: 'MZ',
}

export const seedNotifications: NotificationPrefs = {
  dailySummary: true,
  overspendAlerts: true,
  syncUpdates: true,
}
