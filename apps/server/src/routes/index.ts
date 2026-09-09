import type { FastifyInstance } from 'fastify'
import healthRoutes from './health.js'
import { authRoutes } from './auth.js'
import { betterAuthRoutes } from './better-auth.js'
import { albumRoutes } from './albums.js'
import { stickerRoutes } from './stickers.js'
import { dashboardRoutes } from './dashboard.js'
import { eventRoutes } from './events.js'
import { adminRoutes } from './admin.js'
import { sectionRoutes } from './sections.js'
import { paymentRoutes } from './payments.js'

export default async function registerRoutes(app: FastifyInstance) {
  await app.register(betterAuthRoutes, { prefix: '/api/auth' })
  await app.register(healthRoutes, { prefix: '/api/v1' })
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(albumRoutes, { prefix: '/api/v1/albums' })
  await app.register(stickerRoutes, { prefix: '/api/v1/albums' })
  await app.register(dashboardRoutes, { prefix: '/api/v1/albums' })
  await app.register(eventRoutes, { prefix: '/api/v1/albums' })
  await app.register(adminRoutes, { prefix: '/api/v1/admin' })
  await app.register(sectionRoutes, { prefix: '/api/v1/albums' })
  await app.register(paymentRoutes, { prefix: '/api/v1/payments' })
}
