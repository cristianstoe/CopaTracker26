import { randomBytes } from 'crypto'
import { db } from '../db/index.js'
import { sessions, users } from '../db/schema.js'
import { eq } from 'drizzle-orm'
import { fillMissingGoogleProfileImageForUser } from './profile-image.js'

export const SESSION_COOKIE_NAME = 'ct_session'
export const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7 // 7 days
const SESSION_USER_CACHE_TTL_MS = 30_000

interface SessionUser {
  id: string
  name: string
  email: string
  image: string | null
}

interface CachedSessionUser {
  user: SessionUser
  expiresAtMs: number
  cacheUntilMs: number
}

const sessionUserCache = new Map<string, CachedSessionUser>()

export function generateSessionId(): string {
  return randomBytes(32).toString('hex')
}

export async function createSession(userId: string) {
  const id = generateSessionId()
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)

  await db.insert(sessions).values({
    id,
    token: id,
    userId,
    expiresAt,
  })

  return { id, expiresAt }
}

export async function validateSession(sessionId: string) {
  if (!sessionId) return null

  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1)

  if (!session) return null
  if (session.expiresAt < new Date()) {
    await db.delete(sessions).where(eq(sessions.id, sessionId))
    return null
  }

  return session
}

export async function validateSessionUser(sessionId: string): Promise<SessionUser | null> {
  if (!sessionId) return null

  const now = Date.now()
  const cached = sessionUserCache.get(sessionId)
  if (cached) {
    if (cached.expiresAtMs <= now) {
      sessionUserCache.delete(sessionId)
      return null
    }
    if (cached.cacheUntilMs > now) {
      return cached.user
    }
  }

  const [row] = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      userId: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, sessionId))
    .limit(1)

  if (!row) {
    sessionUserCache.delete(sessionId)
    return null
  }

  const expiresAtMs = row.expiresAt.getTime()
  if (expiresAtMs <= now) {
    sessionUserCache.delete(sessionId)
    await db.delete(sessions).where(eq(sessions.id, sessionId))
    return null
  }

  const image = await fillMissingGoogleProfileImageForUser(row.userId, row.image)

  const user = {
    id: row.userId,
    name: row.name,
    email: row.email,
    image,
  }

  sessionUserCache.set(sessionId, {
    user,
    expiresAtMs,
    cacheUntilMs: Math.min(now + SESSION_USER_CACHE_TTL_MS, expiresAtMs),
  })

  return user
}

export async function invalidateSession(sessionId: string) {
  sessionUserCache.delete(sessionId)
  await db.delete(sessions).where(eq(sessions.id, sessionId))
}

export function getSessionCookie(request: { cookies: Record<string, string | undefined> }): string | undefined {
  return request.cookies[SESSION_COOKIE_NAME]
}

export function setSessionCookie(reply: { setCookie: (name: string, value: string, options: object) => void }, sessionId: string) {
  reply.setCookie(SESSION_COOKIE_NAME, sessionId, {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DURATION_MS / 1000,
  })
}

export function clearSessionCookie(reply: { setCookie: (name: string, value: string, options: object) => void }) {
  reply.setCookie(SESSION_COOKIE_NAME, '', {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
  })
}
