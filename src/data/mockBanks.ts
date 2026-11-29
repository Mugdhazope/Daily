import dayjs from 'dayjs'
import type { BankConnection } from '../types'

export const mockBanks: BankConnection[] = [
  {
    id: 'bank-hdfc',
    bankName: 'HDFC Bank',
    accountType: 'Savings account',
    maskedNumber: '•••• 4821',
    status: 'connected',
    lastSyncedAt: dayjs().subtract(5, 'minute').toISOString(),
    nextSyncAt: dayjs().add(6, 'hour').toISOString(),
  },
  {
    id: 'bank-icici',
    bankName: 'ICICI Bank',
    accountType: 'Salary account',
    maskedNumber: '•••• 9173',
    status: 'sync_delayed',
    lastSyncedAt: dayjs().subtract(2, 'day').toISOString(),
    nextSyncAt: dayjs().add(1, 'hour').toISOString(),
    errorMessage: 'Bank delayed the last data push. Manual refresh may help.',
  },
]

export const availableBanks = [
  { id: 'hdfc', name: 'HDFC Bank' },
  { id: 'icici', name: 'ICICI Bank' },
  { id: 'sbi', name: 'State Bank of India' },
  { id: 'axis', name: 'Axis Bank' },
  { id: 'kotak', name: 'Kotak Mahindra Bank' },
  { id: 'yes', name: 'Yes Bank' },
]
