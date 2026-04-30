import Fastify from 'fastify'
import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import { authPlugin } from './plugins/auth.js'
import registerRoutes from './routes/index.js'
import { registerRequestMetrics } from './lib/request-metrics.js'

export function buildApp() {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
    },
  })

  registerRequestMetrics(app)

  // Plugins
  app.register(cors, {
    origin: true,
    credentials: true,
  })

  app.register(cookie, {
    secret: process.env.SESSION_SECRET || 'fallback-secret-change-me',
    parseOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  })

  app.register(authPlugin)

  // Routes
  app.register(registerRoutes)

  return app
}
