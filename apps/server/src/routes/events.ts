import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/index.js'
import { albumEvents, users } from '../db/schema.js'
import { eq, desc } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'
import { requireAlbumMember } from '../lib/albums.js'

export async function eventRoutes(app: FastifyInstance) {
  app.get('/:id/events', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const membership = await requireAlbumMember(request, reply, albumId)
    if (!membership) return

    const querySchema = z.object({
      limit: z.string().optional().default('50'),
      offset: z.string().optional().default('0'),
    })
    const query = querySchema.parse(request.query)
    const limit = Math.min(100, Math.max(1, Number(query.limit)))
    const offset = Math.max(0, Number(query.offset))

    const events = db
      .select({
        event: albumEvents,
        userName: users.name,
      })
      .from(albumEvents)
      .leftJoin(users, eq(users.id, albumEvents.userId))
      .where(eq(albumEvents.albumId, albumId))
      .orderBy(desc(albumEvents.createdAt))
      .limit(limit)
      .offset(offset)
      .all()

    return {
      events: events.map(e => ({
        id: e.event.id,
        type: e.event.type,
        userName: e.userName,
        payload: e.event.payload ? JSON.parse(e.event.payload) : null,
        createdAt: e.event.createdAt,
      })),
    }
  })
}
