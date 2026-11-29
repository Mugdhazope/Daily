import type { PaymentMethod } from '../../types'

const labels: Record<PaymentMethod, string> = {
  phonepe: 'PhonePe',
  gpay: 'Google Pay',
  upi: 'UPI',
  debit: 'Debit card',
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
}

export function paymentMethodLabel(method: PaymentMethod): string {
  return labels[method]
}
