import type { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { albums, albumStickers, stickers, albumEvents, users } from '../db/schema.js'
import { eq, and, sql, desc } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'
import { requireAlbumMember } from '../lib/albums.js'

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/:id/dashboard', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const membership = await requireAlbumMember(request, reply, albumId)
    if (!membership) return

    const album = await db.select().from(albums).where(eq(albums.id, albumId)).get()
    if (!album) return reply.status(404).send({ error: 'album_nao_encontrado' })

    // Overall counts
    const stats = db
      .select({
        obtained: sql<number>`count(case when ${albumStickers.quantity} >= 1 then 1 end)`,
        missing: sql<number>`count(case when ${albumStickers.quantity} = 0 then 1 end)`,
        duplicates: sql<number>`coalesce(sum(case when ${albumStickers.quantity} >= 2 then ${albumStickers.quantity} - 1 else 0 end), 0)`,
      })
      .from(albumStickers)
      .where(eq(albumStickers.albumId, albumId))
      .get()

    // Section progress
    const sectionProgress = db
      .select({
        section: stickers.section,
        total: sql<number>`count(*)`,
        obtained: sql<number>`count(case when ${albumStickers.quantity} >= 1 then 1 end)`,
      })
      .from(albumStickers)
      .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
      .where(eq(albumStickers.albumId, albumId))
      .groupBy(stickers.section)
      .orderBy(
        sql`count(case when ${albumStickers.quantity} >= 1 then 1 end) desc`,
        sql`count(case when ${albumStickers.quantity} >= 1 then 1 end) * 100 / count(*) desc`,
        stickers.section
      )
      .all()

    // Recent events
    const events = db
      .select({
        event: albumEvents,
        userName: users.name,
      })
      .from(albumEvents)
      .leftJoin(users, eq(users.id, albumEvents.userId))
      .where(eq(albumEvents.albumId, albumId))
      .orderBy(desc(albumEvents.createdAt))
      .limit(10)
      .all()

    const totalMain = 980
    const obtained = stats?.obtained ?? 0
    const missing = stats?.missing ?? 0
    const duplicateTotal = stats?.duplicates ?? 0
    const percent = totalMain > 0 ? Math.round((obtained / totalMain) * 100) : 0

    return {
      album: {
        id: album.id,
        name: album.name,
        inviteCode: album.inviteCode,
      },
      stats: {
        totalMain,
        obtained,
        missing,
        duplicates: duplicateTotal,
        percent,
      },
      sections: sectionProgress.map(s => ({
        section: s.section,
        total: s.total,
        obtained: s.obtained,
        percent: s.total > 0 ? Math.round((s.obtained / s.total) * 100) : 0,
      })),
      recentEvents: events.map(e => ({
        id: e.event.id,
        type: e.event.type,
        userName: e.userName,
        payload: e.event.payload ? JSON.parse(e.event.payload) : null,
        createdAt: e.event.createdAt,
      })),
    }
  })
}
