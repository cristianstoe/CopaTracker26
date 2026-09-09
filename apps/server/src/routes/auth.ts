import { FastifyInstance } from 'fastify'
import { randomUUID } from 'crypto'
import { z } from 'zod'
import { db } from '../db/index.js'
import { accounts, users } from '../db/schema.js'
import { eq } from 'drizzle-orm'
import { hashPassword, verifyPassword } from '../lib/auth.js'
import { createSession, invalidateSession, setSessionCookie, clearSessionCookie } from '../lib/session.js'
import { requireAuth } from '../plugins/auth.js'

const registerSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/register', async (request, reply) => {
    const body = registerSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid input', details: body.error.flatten() })
    }

    const { name, email, password } = body.data

    // Check if email already exists
    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    if (existing) {
      return reply.status(409).send({ error: 'Email already registered' })
    }

    const passwordHash = await hashPassword(password)
    const userId = randomUUID()

    const [user] = await db
      .insert(users)
      .values({ id: userId, name, email, passwordHash })
      .returning({ id: users.id, name: users.name, email: users.email, image: users.image })

    await db.insert(accounts).values({
      id: randomUUID(),
      accountId: email,
      providerId: 'credential',
      userId,
      password: passwordHash,
    })

    const { id: sessionId } = await createSession(user.id)
    setSessionCookie(reply, sessionId)

    return reply.status(201).send({ user })
  })

  fastify.post('/login', async (request, reply) => {
    const body = loginSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid input', details: body.error.flatten() })
    }

    const { email, password } = body.data

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    if (!user) {
      return reply.status(401).send({ error: 'Invalid credentials' })
    }

    if (!user.passwordHash) {
      return reply.status(401).send({ error: 'Invalid credentials' })
    }

    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) {
      return reply.status(401).send({ error: 'Invalid credentials' })
    }

    const { id: sessionId } = await createSession(user.id)
    setSessionCookie(reply, sessionId)

    return reply.send({ user: { id: user.id, name: user.name, email: user.email, image: user.image } })
  })

  fastify.post('/logout', async (request, reply) => {
    const sessionId = request.cookies.ct_session
    if (sessionId) {
      await invalidateSession(sessionId)
    }
    clearSessionCookie(reply)
    return reply.send({ ok: true })
  })

  fastify.get('/me', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    return reply.send({ user: request.user })
  })
}
