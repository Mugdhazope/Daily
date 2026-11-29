/**
 * Thin API stubs shaped like future Django REST Framework endpoints.
 * Today they read from the Zustand store / mock data; swap bodies for fetch later.
 */

import { useFinanceStore } from '../store/financeStore'
import type { BankConnection, BudgetConfig, Transaction } from '../types'

export async function fetchTransactions(): Promise<Transaction[]> {
  // GET /api/transactions/
  return useFinanceStore.getState().transactions
}

export async function createTransaction(
  payload: Omit<Transaction, 'id'>,
): Promise<{ ok: boolean; reason?: string }> {
  // POST /api/transactions/
  return useFinanceStore.getState().addTransaction(payload)
}

export async function patchTransaction(
  id: string,
  patch: Partial<Transaction>,
): Promise<void> {
  // PATCH /api/transactions/:id/
  useFinanceStore.getState().updateTransaction(id, patch)
}

export async function fetchBudget(): Promise<BudgetConfig> {
  // GET /api/budget/
  return useFinanceStore.getState().budget
}

export async function patchBudget(patch: Partial<BudgetConfig>): Promise<BudgetConfig> {
  // PATCH /api/budget/
  useFinanceStore.getState().updateBudget(patch)
  return useFinanceStore.getState().budget
}

export async function fetchBankConnections(): Promise<BankConnection[]> {
  // GET /api/banks/
  return useFinanceStore.getState().banks
}

export async function triggerBankSync(id: string): Promise<void> {
  // POST /api/banks/:id/sync/
  useFinanceStore.getState().syncBank(id)
}
