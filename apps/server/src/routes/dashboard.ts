import type { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { albums, albumStickers, stickers, albumEvents, users, albumMembers } from '../db/schema.js'
import { eq, and, sql, desc } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/:id/dashboard', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }
    const includeEvents = (request.query as { includeEvents?: string }).includeEvents === 'true'

    const [album] = await db
      .select({
        id: albums.id,
        name: albums.name,
        inviteCode: albums.inviteCode,
      })
      .from(albumMembers)
      .innerJoin(albums, eq(albums.id, albumMembers.albumId))
      .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, request.user!.id)))
      .limit(1)
    if (!album) return reply.status(403).send({ error: 'acesso_negado' })

    const [sectionProgress, events] = await Promise.all([
      db
        .select({
          section: stickers.section,
          total: sql<number>`count(*)::int`,
          obtained: sql<number>`count(case when ${albumStickers.quantity} >= 1 then 1 end)::int`,
          missing: sql<number>`count(case when ${albumStickers.quantity} = 0 then 1 end)::int`,
          duplicates: sql<number>`coalesce(sum(case when ${albumStickers.quantity} >= 2 then ${albumStickers.quantity} - 1 else 0 end), 0)::int`,
        })
        .from(albumStickers)
        .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
        .where(and(
          eq(albumStickers.albumId, albumId),
          eq(stickers.collectionScope, 'MAIN_ALBUM')
        ))
        .groupBy(stickers.section)
        .orderBy(
          sql`count(case when ${albumStickers.quantity} >= 1 then 1 end) desc`,
          sql`count(case when ${albumStickers.quantity} >= 1 then 1 end) * 100 / count(*) desc`,
          stickers.section
        ),
      includeEvents
        ? db
            .select({
              event: albumEvents,
              userName: users.name,
            })
            .from(albumEvents)
            .leftJoin(users, eq(users.id, albumEvents.userId))
            .where(eq(albumEvents.albumId, albumId))
            .orderBy(desc(albumEvents.createdAt))
            .limit(10)
        : Promise.resolve([]),
    ])

    const totalMain = sectionProgress.reduce((sum, s) => sum + s.total, 0) || 980
    const obtained = sectionProgress.reduce((sum, s) => sum + s.obtained, 0)
    const missing = sectionProgress.reduce((sum, s) => sum + s.missing, 0)
    const duplicateTotal = sectionProgress.reduce((sum, s) => sum + s.duplicates, 0)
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
