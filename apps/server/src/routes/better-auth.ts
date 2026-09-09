import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { auth } from '../lib/better-auth.js'

function copyRequestHeaders(request: FastifyRequest) {
  const headers = new Headers()

  for (const [key, value] of Object.entries(request.headers)) {
    if (typeof value === 'string') {
      headers.set(key, value)
    } else if (Array.isArray(value)) {
      headers.set(key, value.join(', '))
    }
  }

  return headers
}

function getRequestURL(request: FastifyRequest) {
  const forwardedProto = request.headers['x-forwarded-proto']
  const protocol = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : forwardedProto || 'http'
  const host = request.headers.host || 'localhost'

  return `${protocol}://${host}${request.raw.url || request.url}`
}

async function sendAuthResponse(reply: FastifyReply, response: Response) {
  reply.status(response.status)

  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== 'set-cookie') {
      reply.header(key, value)
    }
  })

  const setCookies = response.headers.getSetCookie?.() || []
  if (setCookies.length > 0) {
    reply.header('set-cookie', setCookies)
  } else {
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) {
      reply.header('set-cookie', setCookie)
    }
  }

  if (response.status === 204) {
    return reply.send()
  }

  const body = Buffer.from(await response.arrayBuffer())
  return reply.send(body)
}

export async function betterAuthRoutes(fastify: FastifyInstance) {
  fastify.route({
    method: ['GET', 'POST'],
    url: '/*',
    handler: async (request, reply) => {
      const headers = copyRequestHeaders(request)
      const init: RequestInit = {
        method: request.method,
        headers,
      }

      if (request.method !== 'GET' && request.method !== 'HEAD' && request.body !== undefined) {
        init.body = typeof request.body === 'string' ? request.body : JSON.stringify(request.body)
        if (!headers.has('content-type')) {
          headers.set('content-type', 'application/json')
        }
      }

      const authRequest = new Request(getRequestURL(request), init)
      const response = await auth.handler(authRequest)

      return sendAuthResponse(reply, response)
    },
  })
}
