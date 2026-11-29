import type { PaymentMethod, SpendingGroup } from '../types'

export interface ParsedExpense {
  amount: number | null
  merchant: string
  categoryId: string
  spendingGroup: SpendingGroup
  paymentMethod: PaymentMethod
  confidence: number
  raw: string
}

const categoryKeywords: { categoryId: string; group: SpendingGroup; words: string[] }[] = [
  { categoryId: 'food', group: 'daily', words: ['lunch', 'dinner', 'breakfast', 'restaurant', 'swiggy', 'zomato', 'food', 'meal'] },
  { categoryId: 'coffee', group: 'daily', words: ['coffee', 'starbucks', 'cafe', 'chai'] },
  { categoryId: 'travel', group: 'daily', words: ['uber', 'ola', 'taxi', 'cab', 'metro', 'travel', 'auto', 'fuel', 'petrol'] },
  { categoryId: 'personal_care', group: 'lifestyle', words: ['nail', 'salon', 'spa', 'haircut', 'personal care'] },
  { categoryId: 'shopping', group: 'lifestyle', words: ['shopping', 'myntra', 'amazon', 'flipkart', 'clothes'] },
  { categoryId: 'entertainment', group: 'lifestyle', words: ['movie', 'netflix', 'concert', 'tickets', 'entertainment'] },
  { categoryId: 'bills', group: 'fixed', words: ['bill', 'electricity', 'rent', 'internet', 'subscription'] },
]

export function parseNaturalLanguageExpense(input: string): ParsedExpense {
  const raw = input.trim()
  const lower = raw.toLowerCase()

  const amountMatch = lower.match(/(?:₹|rs\.?\s*|inr\s*)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i)
  const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : null

  let categoryId = 'other'
  let spendingGroup: SpendingGroup = 'daily'
  let confidence = amount ? 0.5 : 0.2

  for (const rule of categoryKeywords) {
    if (rule.words.some((w) => lower.includes(w))) {
      categoryId = rule.categoryId
      spendingGroup = rule.group
      confidence = amount ? 0.85 : 0.55
      break
    }
  }

  let merchant = 'Expense'
  const atMatch = lower.match(/(?:at|from|on|for)\s+([a-z0-9 &'.-]{2,40})/i)
  if (atMatch) {
    merchant = atMatch[1].replace(/\s+(today|yesterday|this morning).*$/i, '').trim()
    merchant = merchant.charAt(0).toUpperCase() + merchant.slice(1)
  } else if (categoryId === 'food' && lower.includes('lunch')) {
    merchant = 'Lunch'
  } else if (categoryId === 'personal_care' && lower.includes('nail')) {
    merchant = 'Nail appointment'
  } else if (categoryId === 'travel' && lower.includes('uber')) {
    merchant = 'Uber'
  }

  return {
    amount: amount && !Number.isNaN(amount) ? amount : null,
    merchant,
    categoryId,
    spendingGroup,
    paymentMethod: 'upi',
    confidence,
    raw,
  }
}
