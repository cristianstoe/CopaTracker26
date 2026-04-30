import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'
import { validateSessionUser, getSessionCookie } from '../lib/session.js'

// Extend Fastify types
declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string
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

    const user = await validateSessionUser(sessionId)
    if (!user) {
      // Clear invalid cookie
      reply.clearCookie('ct_session', { path: '/' })
      return
    }

    request.user = user
  })
})

export function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    reply.status(401).send({ error: 'Unauthorized' })
    return false
  }
  return true
}
