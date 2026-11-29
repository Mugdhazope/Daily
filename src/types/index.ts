export type TransactionType = 'income' | 'expense'
export type SpendingGroup = 'daily' | 'lifestyle' | 'fixed'
export type PaymentMethod = 'phonepe' | 'gpay' | 'upi' | 'debit' | 'cash' | 'bank_transfer'
export type TransactionSource = 'manual' | 'imported' | 'mock'
export type RolloverMode = 'none' | 'unlimited' | 'capped'
export type BankConnectionStatus =
  | 'not_connected'
  | 'connecting'
  | 'consent_pending'
  | 'connected'
  | 'syncing'
  | 'sync_delayed'
  | 'expired'
  | 'error'

export type CategoryIconKey =
  | 'food'
  | 'travel'
  | 'shopping'
  | 'entertainment'
  | 'lifestyle'
  | 'bills'
  | 'coffee'
  | 'personal_care'
  | 'income'
  | 'other'

export interface Category {
  id: string
  name: string
  icon: CategoryIconKey
  spendingGroup: SpendingGroup
  color: string
}

export interface Transaction {
  id: string
  merchant: string
  amount: number
  type: TransactionType
  categoryId: string
  spendingGroup: SpendingGroup
  paymentMethod: PaymentMethod
  bankAccountId?: string
  datetime: string
  notes?: string
  source: TransactionSource
  externalRef?: string
  ignored?: boolean
  duplicateOf?: string
}

export interface BudgetConfig {
  monthlyIncome: number
  monthlyBudget: number
  dailyAllowance: number
  lifestyleAllowance: number
  fixedAllocation: number
  rollover: RolloverMode
  rolloverCap: number
}

export type SpendingLimitKind = 'default' | 'boost' | 'trip' | 'custom'
export type LimitFunding = 'carry_over' | 'monthly' | 'both'

export interface SpendingLimitPeriod {
  id: string
  kind: SpendingLimitKind
  dailyLimit: number
  startDate: string
  endDate: string | null
  reason?: string
  tripName?: string
  destination?: string
  totalTripBudget?: number
  autoRestore: boolean
  previousDailyLimit: number
  funding?: LimitFunding
}

export interface BankConnection {
  id: string
  bankName: string
  accountType: string
  maskedNumber: string
  status: BankConnectionStatus
  lastSyncedAt?: string
  nextSyncAt?: string
  errorMessage?: string
}

export interface UserProfile {
  name: string
  email: string
  avatarInitials: string
}

export interface NotificationPrefs {
  dailySummary: boolean
  overspendAlerts: boolean
  syncUpdates: boolean
}

export interface InsightItem {
  id: string
  message: string
  tone: 'positive' | 'neutral' | 'warning'
}

export interface CategoryPreference {
  merchantPattern: string
  categoryId: string
}

export interface DailyAllowanceSummary {
  dailyAllowance: number
  spentToday: number
  remainingToday: number
  availableToday: number
  rolledIn: number
  percentRemaining: number
  exceeded: boolean
  exceededBy: number
  message: string
}

export interface MonthlySnapshot {
  totalSpent: number
  monthlyAllowance: number
  remaining: number
  averageDaily: number
  lifestyleSpent: number
  fixedSpent: number
  dailySpent: number
  incomeReceived: number
  transactionCount: number
  averageTransaction: number
}

export interface CategorySpend {
  categoryId: string
  name: string
  icon: CategoryIconKey
  amount: number
  percent: number
  color: string
}
