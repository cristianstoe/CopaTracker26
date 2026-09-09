import { createHmac, timingSafeEqual } from 'crypto'
import { env } from './env.js'

const MP_API_BASE = 'https://api.mercadopago.com'

export class MercadoPagoApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public response: unknown
  ) {
    super(message)
    this.name = 'MercadoPagoApiError'
  }
}

export function assertMercadoPagoConfigured() {
  if (!env.MP_PUBLIC_KEY || !env.MP_ACCESS_TOKEN) {
    throw new Error('Mercado Pago credentials are not configured')
  }
}

async function mercadoPagoRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT'
    body?: unknown
    idempotencyKey?: string
    stageScope?: boolean
  } = {}
): Promise<T> {
  assertMercadoPagoConfigured()

  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
  }

  if (options.stageScope && env.MP_ACCESS_TOKEN.startsWith('TEST-')) {
    headers['X-scope'] = 'stage'
  }

  if (options.idempotencyKey) {
    headers['X-Idempotency-Key'] = options.idempotencyKey
  }

  const response = await fetch(`${MP_API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  const text = await response.text()
  const payload = text ? safeJsonParse(text) : null

  if (!response.ok) {
    throw new MercadoPagoApiError(`Mercado Pago request failed: ${response.status}`, response.status, payload)
  }

  return payload as T
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return { raw: text }
  }
}

export type MercadoPagoOrderPaymentMethod = {
  id: string
  type: string
  token?: string
  installments?: number
}

export type CreateMercadoPagoOrderInput = {
  externalReference: string
  amount: string
  payerEmail: string
  payerCpf?: string
  paymentMethod: MercadoPagoOrderPaymentMethod
  idempotencyKey: string
}

export async function createMercadoPagoOrder(input: CreateMercadoPagoOrderInput) {
  return mercadoPagoRequest<Record<string, unknown>>('/v1/orders', {
    method: 'POST',
    idempotencyKey: input.idempotencyKey,
    body: {
      type: 'online',
      processing_mode: 'automatic',
      total_amount: input.amount,
      external_reference: input.externalReference,
      payer: removeUndefined({
        email: input.payerEmail,
        identification: input.payerCpf
          ? { type: 'CPF', number: input.payerCpf }
          : undefined,
      }),
      transactions: {
        payments: [
          {
            amount: input.amount,
            payment_method: removeUndefined({
              id: input.paymentMethod.id,
              type: input.paymentMethod.type,
              token: input.paymentMethod.token,
              installments: input.paymentMethod.installments ?? 1,
            }),
          },
        ],
      },
      config: {
        online: {
          transaction_security: {
            validation: 'on_fraud_risk',
            liability_shift: 'required',
          },
        },
      },
    },
  })
}

export async function getMercadoPagoOrder(orderId: string) {
  return mercadoPagoRequest<Record<string, unknown>>(`/v1/orders/${encodeURIComponent(orderId)}`)
}

export async function getMercadoPagoPayment(paymentId: string) {
  return mercadoPagoRequest<Record<string, unknown>>(`/v1/payments/${encodeURIComponent(paymentId)}`)
}

export type CreatePreapprovalPlanInput = {
  reason: string
  amount: number
  currencyId: 'BRL'
}

export async function createPreapprovalPlan(input: CreatePreapprovalPlanInput) {
  return mercadoPagoRequest<Record<string, unknown>>('/preapproval_plan', {
    method: 'POST',
    body: {
      reason: input.reason,
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: input.amount,
        currency_id: input.currencyId,
      },
      payment_methods_allowed: {
        payment_types: [{ id: 'credit_card' }],
      },
      back_url: getMercadoPagoBackUrl(),
    },
  })
}

export type CreatePreapprovalInput = {
  planId?: string
  reason: string
  externalReference: string
  payerEmail: string
  cardTokenId: string
  amount: number
  currencyId: 'BRL'
}

export async function createPreapproval(input: CreatePreapprovalInput) {
  const startDate = new Date(Date.now() + 5 * 60 * 1000)
  const endDate = new Date(startDate)
  endDate.setFullYear(endDate.getFullYear() + 5)

  return mercadoPagoRequest<Record<string, unknown>>('/preapproval', {
    method: 'POST',
    stageScope: true,
    body: removeUndefined({
      preapproval_plan_id: input.planId,
      reason: input.reason,
      external_reference: input.externalReference,
      payer_email: input.payerEmail,
      card_token_id: input.cardTokenId,
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        transaction_amount: input.amount,
        currency_id: input.currencyId,
      },
      back_url: getMercadoPagoBackUrl(),
      notification_url: getNotificationUrl(),
      status: 'authorized',
    }),
  })
}

export type CreatePendingPreapprovalInput = {
  reason: string
  externalReference: string
  payerEmail: string
  amount: number
  currencyId: 'BRL'
}

export async function createPendingPreapproval(input: CreatePendingPreapprovalInput) {
  return mercadoPagoRequest<Record<string, unknown>>('/preapproval', {
    method: 'POST',
    body: {
      reason: input.reason,
      external_reference: input.externalReference,
      payer_email: input.payerEmail,
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: input.amount,
        currency_id: input.currencyId,
      },
      back_url: getMercadoPagoBackUrl(),
      notification_url: getNotificationUrl(),
      status: 'pending',
    },
  })
}

export async function getPreapproval(preapprovalId: string) {
  return mercadoPagoRequest<Record<string, unknown>>(`/preapproval/${encodeURIComponent(preapprovalId)}`)
}

export async function getAuthorizedPayment(authorizedPaymentId: string) {
  return mercadoPagoRequest<Record<string, unknown>>(`/authorized_payments/${encodeURIComponent(authorizedPaymentId)}`)
}

export async function cancelPreapproval(preapprovalId: string) {
  return mercadoPagoRequest<Record<string, unknown>>(`/preapproval/${encodeURIComponent(preapprovalId)}`, {
    method: 'PUT',
    body: {
      status: 'canceled',
    },
  })
}

export function verifyMercadoPagoWebhookSignature(input: {
  signatureHeader?: string | string[]
  requestIdHeader?: string | string[]
  dataId?: string | number | null
  secret: string
}): boolean {
  const signatureHeader = normalizeHeader(input.signatureHeader)
  const requestId = normalizeHeader(input.requestIdHeader)

  if (!signatureHeader || !requestId || !input.dataId) return false

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [key, value] = part.split('=')
      return [key?.trim(), value?.trim()]
    })
  )

  const ts = parts.ts
  const v1 = parts.v1
  if (!ts || !v1) return false

  const dataId = String(input.dataId).toLowerCase()
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`
  const calculated = createHmac('sha256', input.secret).update(manifest).digest('hex')

  const expectedBuffer = Buffer.from(v1, 'hex')
  const calculatedBuffer = Buffer.from(calculated, 'hex')
  if (expectedBuffer.length !== calculatedBuffer.length) return false

  return timingSafeEqual(expectedBuffer, calculatedBuffer)
}

function normalizeHeader(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function removeUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as T
}

function getMercadoPagoBackUrl() {
  const backUrl = env.MP_BACK_URL || env.CLIENT_ORIGIN
  if (!backUrl) {
    throw new Error('MP_BACK_URL must be configured with the public app URL')
  }

  const parsed = new URL(backUrl)
  if (parsed.protocol !== 'https:') {
    throw new Error('MP_BACK_URL must use HTTPS')
  }
  if (['localhost', '127.0.0.1', '0.0.0.0'].includes(parsed.hostname)) {
    throw new Error('MP_BACK_URL must be public; Mercado Pago rejects localhost URLs')
  }
  if (parsed.pathname === '/') {
    parsed.pathname = '/premium'
  }

  return parsed.toString()
}

function getNotificationUrl() {
  const backUrl = env.MP_BACK_URL || env.CLIENT_ORIGIN
  if (!backUrl) return undefined
  const parsed = new URL(backUrl)
  parsed.pathname = '/api/v1/payments/webhook'
  return parsed.toString()
}
