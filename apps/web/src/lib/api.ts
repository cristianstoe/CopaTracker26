const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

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
    api(`/albums/${albumId}/stickers/catalog`),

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

export default api
