const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'
const CATALOG_CACHE_VERSION = 'catalog-2026-05-01-v2'

async function api(path: string, options: RequestInit = {}) {
  const body = options.body ?? (['POST', 'PUT', 'PATCH'].includes(options.method || '') ? '{}' : undefined)
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    ...(body ? { body } : {}),
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    credentials: 'include',
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const error = new Error(data?.error || `HTTP ${res.status}`)
    ;(error as any).status = res.status
    ;(error as any).data = data
    throw error
  }

  return data
}

export function getApiErrorMessage(error: unknown, fallback = 'Erro inesperado') {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { message?: string; error?: string } }).data
    return data?.message || data?.error || fallback
  }
  if (error instanceof Error) return error.message
  return fallback
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    api('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    api('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  logout: () => api('/auth/logout', { method: 'POST' }),

  me: () => api('/auth/me'),
}

export const albumApi = {
  list: () => api('/albums'),

  get: (id: number) => api(`/albums/${id}`),

  create: (body: { name: string; collectionId?: number }) =>
    api('/albums', { method: 'POST', body: JSON.stringify(body) }),

  update: (id: number, body: { name: string }) =>
    api(`/albums/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  delete: (id: number) => api(`/albums/${id}`, { method: 'DELETE' }),

  invite: (id: number) =>
    api(`/albums/${id}/invite`, { method: 'POST' }),

  join: (inviteCode: string) =>
    api('/albums/join', { method: 'POST', body: JSON.stringify({ inviteCode }) }),

  members: (id: number) => api(`/albums/${id}/members`),

  removeMember: (albumId: number, userId: string) =>
    api(`/albums/${albumId}/members/${userId}`, { method: 'DELETE' }),
}

export const stickerApi = {
  list: (albumId: number, params?: { search?: string; section?: string; team?: string; type?: string; status?: string }) => {
    const query = new URLSearchParams()
    if (params?.search) query.set('search', params.search)
    if (params?.section) query.set('section', params.section)
    if (params?.team) query.set('team', params.team)
    if (params?.type) query.set('type', params.type)
    if (params?.status) query.set('status', params.status)
    return api(`/albums/${albumId}/stickers?${query.toString()}`)
  },

  catalog: (albumId: number) =>
    api(`/albums/${albumId}/stickers/catalog?cv=${CATALOG_CACHE_VERSION}`),

  quantities: (albumId: number) =>
    api(`/albums/${albumId}/stickers/quantities`),

  increment: (albumId: number, stickerId: number) =>
    api(`/albums/${albumId}/stickers/${stickerId}/increment`, { method: 'POST' }),

  decrement: (albumId: number, stickerId: number) =>
    api(`/albums/${albumId}/stickers/${stickerId}/decrement`, { method: 'POST' }),

  batch: (albumId: number, codes: string[]) =>
    api(`/albums/${albumId}/stickers/batch`, { method: 'POST', body: JSON.stringify({ codes }) }),
}

export const dashboardApi = {
  get: (albumId: number, params?: { includeEvents?: boolean }) => {
    const query = new URLSearchParams()
    if (params?.includeEvents) query.set('includeEvents', 'true')
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return api(`/albums/${albumId}/dashboard${suffix}`)
  },
}

export const sectionApi = {
  list: (albumId: number) => api(`/albums/${albumId}/sections`),
}

export const eventsApi = {
  list: (albumId: number, params?: { limit?: number; offset?: number }) => {
    const query = new URLSearchParams()
    if (params?.limit) query.set('limit', String(params.limit))
    if (params?.offset) query.set('offset', String(params.offset))
    return api(`/albums/${albumId}/events?${query.toString()}`)
  },
}

export type PlanSlug = 'free' | 'premium_monthly' | 'premium_lifetime'

export interface PlanFeatures {
  maxAlbums: number
  maxStickers: number
  maxMembers: number
  darkMode: boolean
}

export interface PaymentPlanSummary {
  slug: PlanSlug
  name: string
  priceCents: number | null
  priceFormatted: string
  mpPlanId: string | null
}

export interface PaymentStatusResponse {
  plan: {
    slug: PlanSlug
    name: string
    status: string
    currentPeriodEnd: string | null
  } | null
  isPremium: boolean
  features: PlanFeatures
  message?: string
}

export interface LifetimeIntentResponse {
  paymentId: number
  plan: PaymentPlanSummary
  amount: number
  publicKey: string
  externalReference: string
  allowedPaymentMethods: string[]
}

export interface SubscriptionIntentResponse {
  mpPlanId?: string | null
  plan: PaymentPlanSummary
  amount: number
  publicKey: string
  checkoutMode?: 'hosted_redirect'
}

export interface CardPaymentFormData {
  token?: string
  payment_method_id: string
  payment_type_id: string
  installments?: number
  issuer_id?: string
  payer?: {
    email?: string
  }
  [key: string]: unknown
}

export interface PaymentResultResponse {
  accepted?: boolean
  alreadyCancelled?: boolean
  requiresAction?: boolean
  success?: boolean
  status: string
  message: string
  paymentId?: number
  subscriptionId?: number
  mpPaymentId?: string | null
  mpOrderId?: string | null
  mpPreapprovalId?: string
  checkoutUrl?: string
  challengeUrl?: string | null
  currentPeriodEnd?: string | null
}

export const paymentsApi = {
  status: () => api('/payments/status') as Promise<PaymentStatusResponse>,

  createLifetimeIntent: () =>
    api('/payments/intent', {
      method: 'POST',
      body: JSON.stringify({ planSlug: 'premium_lifetime' }),
    }) as Promise<LifetimeIntentResponse>,

  createSubscriptionIntent: () =>
    api('/payments/subscription/intent', {
      method: 'POST',
      body: JSON.stringify({ planSlug: 'premium_monthly' }),
    }) as Promise<SubscriptionIntentResponse>,

  processLifetimePayment: (body: { paymentId: number; formData: CardPaymentFormData }) =>
    api('/payments/process', {
      method: 'POST',
      body: JSON.stringify(body),
    }) as Promise<PaymentResultResponse>,

  refreshPayment: (body: { paymentId: number }) =>
    api('/payments/refresh', {
      method: 'POST',
      body: JSON.stringify(body),
    }) as Promise<PaymentResultResponse>,

  createSubscription: (body: {
    mpPlanId?: string
    cardToken?: string
    paymentMethodId?: string
    issuerId?: string
    payerEmail?: string
    flow?: 'hosted_redirect' | 'direct_authorized'
  }) =>
    api('/payments/subscription/create', {
      method: 'POST',
      body: JSON.stringify(body),
    }) as Promise<PaymentResultResponse>,

  cancel: () => api('/payments/cancel', { method: 'POST' }) as Promise<PaymentResultResponse>,
}

// ─── Admin API ───
export interface AdminStats {
  users: {
    total: number
    today: number
    thisWeek: number
    thisMonth: number
    premium: number
    premiumRate: number
  }
  albums: {
    total: number
    today: number
  }
  events: {
    total: number
    today: number
    thisWeek: number
  }
  payments: {
    total: number
    revenueCents: number
    revenueFormatted: string
  }
}

export interface TimelinePoint {
  date: string
  count: number
}

export interface AdminUser {
  id: string
  name: string
  email: string
  image: string | null
  planStatus: string
  createdAt: string
  lastActiveAt: string | null
}

export interface AdminAlbum {
  id: number
  name: string
  inviteCode: string
  isPublic: boolean
  createdAt: string
  memberCount: number
  eventCount: number
}

export interface AdminEvent {
  id: number
  albumId: number
  userId: string | null
  userName: string | null
  type: string
  payload: unknown
  createdAt: string
}

export interface AdminPaymentSummary {
  summary: {
    approvedCount: number
    approvedRevenueCents: number
    approvedRevenueFormatted: string
    pendingCount: number
  }
  subscriptions: { status: string; count: number }[]
  recent: {
    id: number
    amountCents: number
    status: string
    createdAt: string
    userName: string | null
  }[]
}

export interface AdminHealth {
  status: string
  timestamp: string
  environment: string
  database: {
    users: number
    albums: number
    albumStickers: number
    events: number
    payments: number
  }
}

export const adminApi = {
  stats: () => api('/admin/stats') as Promise<AdminStats>,
  usersTimeline: (days?: number) =>
    api(`/admin/stats/users-timeline?days=${days || 30}`) as Promise<{ timeline: TimelinePoint[] }>,
  eventsTimeline: (days?: number) =>
    api(`/admin/stats/events-timeline?days=${days || 30}`) as Promise<{ timeline: TimelinePoint[] }>,
  users: (limit?: number, offset?: number) =>
    api(`/admin/users?limit=${limit || 50}&offset=${offset || 0}`) as Promise<{ users: AdminUser[]; total: number }>,
  userDetail: (id: string) => api(`/admin/users/${id}`) as Promise<unknown>,
  albums: (limit?: number, offset?: number) =>
    api(`/admin/albums?limit=${limit || 50}&offset=${offset || 0}`) as Promise<{ albums: AdminAlbum[]; total: number }>,
  events: (limit?: number, offset?: number) =>
    api(`/admin/events?limit=${limit || 100}&offset=${offset || 0}`) as Promise<{ events: AdminEvent[] }>,
  payments: () => api('/admin/payments') as Promise<AdminPaymentSummary>,
  health: () => api('/admin/health') as Promise<AdminHealth>,
  backup: () => api('/admin/backup', { method: 'POST' }) as Promise<{ success: boolean; file: string }>,
  backups: () => api('/admin/backups') as Promise<{ backups: { name: string; size: number; createdAt: string }[] }>,
}

export default api
