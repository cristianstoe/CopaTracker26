import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'
import { validateSession, getSessionCookie } from '../lib/session.js'
import { db } from '../db/index.js'
import { users } from '../db/schema.js'
import { eq } from 'drizzle-orm'

// Extend Fastify types
declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: number
      name: string
      email: string
    }
  }
}

export const authPlugin: FastifyPluginAsync = fp(async (fastify: FastifyInstance) => {
  fastify.decorateRequest('user', undefined)

  fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    const sessionId = getSessionCookie(request)
    if (!sessionId) return

    const session = await validateSession(sessionId)
    if (!session) {
      // Clear invalid cookie
      reply.clearCookie('ct_session', { path: '/' })
      return
    }

    const [user] = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1)

    if (user) {
      request.user = user
    }
  })
})

export function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    reply.status(401).send({ error: 'Unauthorized' })
    return false
  }
  return true
}
