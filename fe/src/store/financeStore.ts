import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { categories as seedCategories } from '../data/categories'
import { mockBanks } from '../data/mockBanks'
import { mockTransactions } from '../data/mockTransactions'
import { seedBudget, seedNotifications, seedProfile } from '../data/seedBudget'
import { seedLimitHistory } from '../data/seedLimits'
import type {
  BankConnection,
  BudgetConfig,
  Category,
  CategoryPreference,
  NotificationPrefs,
  SpendingLimitPeriod,
  Transaction,
  UserProfile,
} from '../types'
import { dayjs } from '../utils/dates'
import { wouldDuplicate } from '../utils/duplicates'
import { closeOpenPeriods, getActiveLimitPeriod } from '../utils/spendingLimits'

type ColorScheme = 'light' | 'dark'

interface FinanceState {
  transactions: Transaction[]
  categories: Category[]
  budget: BudgetConfig
  banks: BankConnection[]
  profile: UserProfile
  notifications: NotificationPrefs
  categoryPreferences: CategoryPreference[]
  limitHistory: SpendingLimitPeriod[]
  colorScheme: ColorScheme
  addExpenseOpen: boolean
  limitSheetOpen: boolean
  tripSheetOpen: boolean
  limitSheetMode: 'daily' | 'weekly' | 'monthly'
  hydrated: boolean

  setAddExpenseOpen: (open: boolean) => void
  setLimitSheetOpen: (open: boolean, mode?: 'daily' | 'weekly' | 'monthly') => void
  setTripSheetOpen: (open: boolean) => void
  setColorScheme: (scheme: ColorScheme) => void
  addTransaction: (tx: Omit<Transaction, 'id'> & { id?: string }) => { ok: boolean; reason?: string }
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  setIgnored: (id: string, ignored: boolean) => void
  updateBudget: (patch: Partial<BudgetConfig>) => void
  updateCategory: (id: string, patch: Partial<Category>) => void
  updateProfile: (patch: Partial<UserProfile>) => void
  updateNotifications: (patch: Partial<NotificationPrefs>) => void
  rememberCategoryPreference: (merchant: string, categoryId: string) => void
  updateBank: (id: string, patch: Partial<BankConnection>) => void
  addBank: (bank: BankConnection) => void
  syncBank: (id: string) => void
  applyLimitChange: (input: {
    dailyLimit: number
    kind: SpendingLimitPeriod['kind']
    startDate: string
    endDate: string | null
    reason?: string
    autoRestore?: boolean
    funding?: SpendingLimitPeriod['funding']
  }) => void
  enableTripMode: (input: {
    tripName: string
    destination?: string
    startDate: string
    endDate: string
    dailyLimit: number
    totalTripBudget: number
    autoRestore: boolean
    funding?: SpendingLimitPeriod['funding']
  }) => void
  endTripIfExpired: () => void
  setHydrated: (value: boolean) => void
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      transactions: mockTransactions,
      categories: seedCategories,
      budget: seedBudget,
      banks: mockBanks,
      profile: seedProfile,
      notifications: seedNotifications,
      categoryPreferences: [],
      limitHistory: seedLimitHistory,
      colorScheme: 'dark',
      addExpenseOpen: false,
      limitSheetOpen: false,
      tripSheetOpen: false,
      limitSheetMode: 'daily',
      hydrated: false,

      setAddExpenseOpen: (open) => set({ addExpenseOpen: open }),
      setLimitSheetOpen: (open, mode = 'daily') =>
        set({ limitSheetOpen: open, limitSheetMode: mode }),
      setTripSheetOpen: (open) => set({ tripSheetOpen: open }),
      setColorScheme: (scheme) => set({ colorScheme: scheme }),
      setHydrated: (value) => set({ hydrated: value }),

      addTransaction: (tx) => {
        const state = get()
        if (tx.externalRef && wouldDuplicate(state.transactions, tx.externalRef)) {
          return { ok: false, reason: 'Duplicate bank transaction already imported.' }
        }

        const preferred = state.categoryPreferences.find((p) =>
          tx.merchant.toLowerCase().includes(p.merchantPattern.toLowerCase()),
        )

        const next: Transaction = {
          ...tx,
          id: tx.id ?? createId('tx'),
          categoryId: preferred?.categoryId ?? tx.categoryId,
          source: tx.source ?? 'manual',
        }

        set({ transactions: [next, ...state.transactions] })
        return { ok: true }
      },

      updateTransaction: (id, patch) => {
        set({
          transactions: get().transactions.map((tx) =>
            tx.id === id ? { ...tx, ...patch } : tx,
          ),
        })
        if (patch.categoryId) {
          const tx = get().transactions.find((t) => t.id === id)
          if (tx) get().rememberCategoryPreference(tx.merchant, patch.categoryId)
        }
      },

      deleteTransaction: (id) => {
        set({ transactions: get().transactions.filter((tx) => tx.id !== id) })
      },

      setIgnored: (id, ignored) => {
        set({
          transactions: get().transactions.map((tx) =>
            tx.id === id ? { ...tx, ignored } : tx,
          ),
        })
      },

      updateBudget: (patch) => set({ budget: { ...get().budget, ...patch } }),

      updateCategory: (id, patch) => {
        set({
          categories: get().categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })
      },

      updateProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),

      updateNotifications: (patch) =>
        set({ notifications: { ...get().notifications, ...patch } }),

      rememberCategoryPreference: (merchant, categoryId) => {
        const pattern = merchant.trim().toLowerCase()
        if (!pattern) return
        const existing = get().categoryPreferences.filter(
          (p) => p.merchantPattern !== pattern,
        )
        set({
          categoryPreferences: [...existing, { merchantPattern: pattern, categoryId }],
        })
      },

      updateBank: (id, patch) => {
        set({
          banks: get().banks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        })
      },

      addBank: (bank) => set({ banks: [...get().banks, bank] }),

      syncBank: (id) => {
        const { updateBank } = get()
        updateBank(id, { status: 'syncing' })
        window.setTimeout(() => {
          updateBank(id, {
            status: 'connected',
            lastSyncedAt: new Date().toISOString(),
            nextSyncAt: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
            errorMessage: undefined,
          })
        }, 1600)
      },

      applyLimitChange: (input) => {
        const state = get()
        const previous =
          getActiveLimitPeriod(state.limitHistory)?.dailyLimit ?? state.budget.dailyAllowance
        const closed = closeOpenPeriods(state.limitHistory, input.startDate)
        const period: SpendingLimitPeriod = {
          id: createId('limit'),
          kind: input.kind,
          dailyLimit: input.dailyLimit,
          startDate: input.startDate,
          endDate: input.endDate,
          reason: input.reason,
          autoRestore: input.autoRestore ?? false,
          previousDailyLimit: previous,
          funding: input.funding,
        }
        set({
          limitHistory: [...closed, period],
          budget: { ...state.budget, dailyAllowance: input.dailyLimit },
        })
      },

      enableTripMode: (input) => {
        const state = get()
        const previous =
          getActiveLimitPeriod(state.limitHistory)?.dailyLimit ?? state.budget.dailyAllowance
        const closed = closeOpenPeriods(state.limitHistory, input.startDate)
        const period: SpendingLimitPeriod = {
          id: createId('trip'),
          kind: 'trip',
          dailyLimit: input.dailyLimit,
          startDate: input.startDate,
          endDate: input.endDate,
          reason: input.tripName,
          tripName: input.tripName,
          destination: input.destination,
          totalTripBudget: input.totalTripBudget,
          autoRestore: input.autoRestore,
          previousDailyLimit: previous,
          funding: input.funding ?? 'both',
        }
        set({
          limitHistory: [...closed, period],
          budget: { ...state.budget, dailyAllowance: input.dailyLimit },
          tripSheetOpen: false,
        })
      },

      endTripIfExpired: () => {
        const state = get()
        const active = getActiveLimitPeriod(state.limitHistory)
        if (!active || active.kind !== 'trip' || !active.endDate || !active.autoRestore) return
        if (dayjs().isSameOrBefore(dayjs(active.endDate), 'day')) return

        const restoreLimit = active.previousDailyLimit
        const closed = state.limitHistory.map((p) =>
          p.id === active.id ? { ...p, endDate: active.endDate } : p,
        )
        const restored: SpendingLimitPeriod = {
          id: createId('limit'),
          kind: 'default',
          dailyLimit: restoreLimit,
          startDate: dayjs().startOf('day').toISOString(),
          endDate: null,
          reason: 'Restored after trip',
          autoRestore: false,
          previousDailyLimit: active.dailyLimit,
        }
        set({
          limitHistory: [...closed, restored],
          budget: { ...state.budget, dailyAllowance: restoreLimit },
        })
      },
    }),
    {
      name: 'daily-finance-store',
      version: 3,
      migrate: () => ({
        transactions: mockTransactions,
        categories: seedCategories,
        budget: seedBudget,
        banks: mockBanks,
        profile: seedProfile,
        notifications: seedNotifications,
        categoryPreferences: [],
        limitHistory: seedLimitHistory,
        colorScheme: 'dark' as const,
      }),
      partialize: (state) => ({
        transactions: state.transactions,
        categories: state.categories,
        budget: state.budget,
        banks: state.banks,
        profile: state.profile,
        notifications: state.notifications,
        categoryPreferences: state.categoryPreferences,
        limitHistory: state.limitHistory,
        colorScheme: state.colorScheme,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true)
        state?.endTripIfExpired()
      },
    },
  ),
)
