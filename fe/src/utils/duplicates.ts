import type { Transaction } from '../types'

export function findDuplicateIds(transactions: Transaction[]): Set<string> {
  const byRef = new Map<string, Transaction[]>()
  for (const tx of transactions) {
    if (!tx.externalRef || tx.ignored) continue
    const list = byRef.get(tx.externalRef) ?? []
    list.push(tx)
    byRef.set(tx.externalRef, list)
  }

  const duplicates = new Set<string>()
  for (const list of byRef.values()) {
    if (list.length > 1) {
      list.forEach((tx) => duplicates.add(tx.id))
    }
  }
  return duplicates
}

export function wouldDuplicate(
  transactions: Transaction[],
  externalRef: string | undefined,
): boolean {
  if (!externalRef) return false
  return transactions.some((tx) => tx.externalRef === externalRef && !tx.ignored)
}
