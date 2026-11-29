const formatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const formatterPrecise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export function formatINR(amount: number, precise = false): string {
  return (precise ? formatterPrecise : formatter).format(Math.abs(amount))
}

export function formatSignedINR(amount: number, type: 'income' | 'expense' = 'expense'): string {
  const sign = type === 'income' ? '+' : '−'
  return `${sign}${formatINR(amount)}`
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`
}
