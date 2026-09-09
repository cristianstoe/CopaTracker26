import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from '../lib/better-auth.js'
import { validateSessionUser, getSessionCookie } from '../lib/session.js'
import { fillMissingGoogleProfileImageForUser } from '../lib/profile-image.js'
import { db } from '../db/index.js'
import { users } from '../db/schema.js'
import { eq, sql } from 'drizzle-orm'
import { env } from '../lib/env.js'

// Extend Fastify types
declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string
      name: string
      email: string
      image: string | null
    }
  }
}

export const authPlugin: FastifyPluginAsync = fp(async (fastify: FastifyInstance) => {
  fastify.decorateRequest('user', undefined)

  fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    const betterAuthSession = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    }).catch(() => null)

    if (betterAuthSession?.user) {
      const image = await fillMissingGoogleProfileImageForUser(
        betterAuthSession.user.id,
        betterAuthSession.user.image,
      )

      request.user = {
        id: betterAuthSession.user.id,
        name: betterAuthSession.user.name,
        email: betterAuthSession.user.email,
        image,
      }

      // Update last active (fire and forget, don't block request)
      db.update(users)
        .set({ lastActiveAt: sql`now()` })
        .where(eq(users.id, betterAuthSession.user.id))
        .catch(() => undefined)

      return
    }

    const sessionId = getSessionCookie(request)
    if (!sessionId) return

    const user = await validateSessionUser(sessionId)
    if (!user) {
      // Clear invalid cookie
      reply.clearCookie('ct_session', { path: '/' })
      return
    }

    request.user = user

    // Update last active (fire and forget)
    db.update(users)
      .set({ lastActiveAt: sql`now()` })
      .where(eq(users.id, user.id))
      .catch(() => undefined)
  })
})

export function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    reply.status(401).send({ error: 'Unauthorized' })
    return false
  }
  return true
}

export function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  if (!requireAuth(request, reply)) return false
  if (!env.ADMIN_EMAILS.includes(request.user!.email)) {
    reply.status(403).send({ error: 'Forbidden', message: 'Admin access required' })
    return false
  }
  return true
}
