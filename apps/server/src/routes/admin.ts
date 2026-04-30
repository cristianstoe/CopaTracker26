import type { FastifyInstance } from 'fastify'
import fs from 'fs'
import path from 'path'
import { backupDatabase } from '../db/index.js'
import { env } from '../lib/env.js'
import { requireAuth } from '../plugins/auth.js'

function getBackupDir(): string {
  const dbDir = path.dirname(env.DATABASE_URL)
  return path.join(dbDir, 'backups')
}

export async function adminRoutes(app: FastifyInstance) {
  // Disparar backup manual
  app.post('/backup', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const backupDir = getBackupDir()
    const now = new Date()
    const timestamp = now.toISOString().replace(/[:T]/g, '-').split('.')[0]
    const filename = `album-${timestamp}.sqlite`
    const destination = path.join(backupDir, filename)

    try {
      backupDatabase(destination)
      return { success: true, file: filename, path: destination }
    } catch (err: any) {
      return reply.status(500).send({ error: 'backup_failed', message: err.message })
    }
  })

  // Listar backups disponíveis
  app.get('/backups', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const backupDir = getBackupDir()
    if (!fs.existsSync(backupDir)) {
      return { backups: [] }
    }

    const files = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.sqlite'))
      .map(f => {
        const stat = fs.statSync(path.join(backupDir, f))
        return {
          name: f,
          size: stat.size,
          createdAt: stat.birthtime.toISOString(),
        }
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return { backups: files }
  })
}
