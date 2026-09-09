import { randomUUID } from 'crypto'

export const FREE_LIMITS = {
  maxAlbums: 1,
  maxStickers: 325,
  maxMembers: 2,
  darkMode: false,
} as const

export const PREMIUM_LIMITS = {
  maxAlbums: -1,
  maxStickers: 980,
  maxMembers: -1,
  darkMode: true,
} as const

export type PlanSlug = 'free' | 'premium_monthly' | 'premium_lifetime'
export type InternalPaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded' | 'cancelled'
export type InternalSubscriptionStatus = 'pending' | 'active' | 'cancelled' | 'past_due' | 'expired'

export function generatePaymentExternalReference(userId: string, planSlug: PlanSlug): string {
  return `ct26_user_${userId}_${planSlug}_${Date.now()}`
}

export function generateIdempotencyKey(): string {
  return randomUUID()
}

export function formatPrice(priceCents: number | null): string {
  if (priceCents === null) return 'R$ 0,00'
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(priceCents / 100)
}

export function centsToAmountString(priceCents: number): string {
  return (priceCents / 100).toFixed(2)
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months)
  return result
}

export function mapPaymentStatus(status?: string, statusDetail?: string): InternalPaymentStatus {
  const normalized = (status || statusDetail || '').toLowerCase()

  if (['approved', 'processed', 'accredited'].includes(normalized)) return 'approved'
  if (['rejected', 'failed'].includes(normalized)) return 'rejected'
  if (['cancelled', 'canceled', 'expired'].includes(normalized)) return 'cancelled'
  if (['refunded', 'charged_back'].includes(normalized)) return 'refunded'

  return 'pending'
}

export function mapSubscriptionStatus(status?: string): InternalSubscriptionStatus {
  const normalized = (status || '').toLowerCase()

  if (['authorized', 'active'].includes(normalized)) return 'active'
  if (['cancelled', 'canceled'].includes(normalized)) return 'cancelled'
  if (normalized === 'paused') return 'past_due'
  if (normalized === 'expired') return 'expired'

  return 'pending'
}

export function isPremiumPlan(slug: string): boolean {
  return slug === 'premium_monthly' || slug === 'premium_lifetime'
}

export function getPlanFeatures(slug: string) {
  return isPremiumPlan(slug) ? PREMIUM_LIMITS : FREE_LIMITS
}

export function isUserPremium(planStatus: string, planExpiresAt: Date | null | undefined): boolean {
  if (planStatus !== 'premium') return false
  if (!planExpiresAt) return true // Lifetime nunca expira
  return new Date(planExpiresAt) > new Date()
}

export function sanitizeMpResponse(response: Record<string, unknown>): Record<string, unknown> {
  const clone = JSON.parse(JSON.stringify(response))
  if (clone.transactions?.payments && Array.isArray(clone.transactions.payments)) {
    clone.transactions.payments = clone.transactions.payments.map((p: Record<string, unknown>) => {
      if (p.payment_method && typeof p.payment_method === 'object') {
        const sanitized = { ...p.payment_method } as Record<string, unknown>
        if ('token' in sanitized) {
          sanitized.token = '[REDACTED]'
        }
        return { ...p, payment_method: sanitized }
      }
      return p
    })
  }
  return clone
}
