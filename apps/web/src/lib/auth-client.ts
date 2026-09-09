import { createAuthClient } from 'better-auth/react'

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

function resolveAuthBaseURL() {
  if (import.meta.env.VITE_AUTH_URL) {
    return import.meta.env.VITE_AUTH_URL
  }

  if (apiBase.startsWith('http://') || apiBase.startsWith('https://')) {
    return apiBase.replace(/\/api\/v1\/?$/, '/api/auth')
  }

  return `${window.location.origin}/api/auth`
}

export const authClient = createAuthClient({
  baseURL: resolveAuthBaseURL(),
})
