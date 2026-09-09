import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { authApi } from '../lib/api'
import { authClient } from '../lib/auth-client'

interface User {
  id: string
  name: string
  email: string
  image: string | null
  isAdmin: boolean
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toUser(user: { id: string; name: string; email: string; image?: string | null }, isAdmin = false): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    isAdmin,
  }
}

function getAuthErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authClient.getSession()
      .then(async (result) => {
        if (result.data?.user) {
          // Check admin status
          let isAdmin = false
          try {
            const check = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'}/admin/check`, {
              credentials: 'include',
            })
            if (check.ok) {
              const data = await check.json()
              isAdmin = data.isAdmin
            }
          } catch {
            // ignore
          }
          setUser(toUser(result.data.user, isAdmin))
          return
        }
        setUser(null)
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const checkAdminStatus = async () => {
    try {
      const check = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'}/admin/check`, {
        credentials: 'include',
      })
      if (check.ok) {
        const data = await check.json()
        return data.isAdmin as boolean
      }
    } catch {
      // ignore
    }
    return false
  }

  const login = async (email: string, password: string) => {
    const result = await authClient.signIn.email({ email, password })
    if (result.error) {
      throw new Error(getAuthErrorMessage(result.error, 'Falha no login'))
    }
    if (result.data?.user) {
      const isAdmin = await checkAdminStatus()
      setUser(toUser(result.data.user, isAdmin))
    }
  }

  const register = async (name: string, email: string, password: string) => {
    const result = await authClient.signUp.email({ name, email, password })
    if (result.error) {
      throw new Error(getAuthErrorMessage(result.error, 'Falha no cadastro'))
    }
    if (result.data?.user) {
      const isAdmin = await checkAdminStatus()
      setUser(toUser(result.data.user, isAdmin))
    }
  }

  const signInWithGoogle = async () => {
    const result = await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/',
    })

    if (result.error) {
      throw new Error(getAuthErrorMessage(result.error, 'Falha ao entrar com Google'))
    }
  }

  const logout = async () => {
    await authClient.signOut()
    await authApi.logout().catch(() => undefined)
    setUser(null)
  }

  const refreshUser = async () => {
    const result = await authClient.getSession()
    if (result.data?.user) {
      setUser(toUser(result.data.user))
    } else {
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, signInWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
