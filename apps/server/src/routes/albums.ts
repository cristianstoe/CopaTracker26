import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/index.js'
import { albums, albumMembers, collections, users, albumStickers, subscriptions } from '../db/schema.js'
import { eq, and, sql, count } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'
import { generateInviteCode, requireAlbumMember, requireAlbumAdmin } from '../lib/albums.js'
import { initializeAlbumStickers, recordAlbumEvent } from '../lib/stickers.js'
import { isUserPremium } from '../lib/payments.js'

const createAlbumSchema = z.object({
  name: z.string().min(1).max(100),
  collectionId: z.number().int().optional(),
})

const joinAlbumSchema = z.object({
  inviteCode: z.string().min(1).max(20),
})

export async function albumRoutes(fastify: FastifyInstance) {
  // ── Create album ──
  fastify.post('/', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const body = createAlbumSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid input', details: body.error.flatten() })
    }

    const { name, collectionId } = body.data
    const userId = request.user!.id

    // ── Paywall: Free users can only create 1 album ──
    const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
    if (userRow && !isUserPremium(userRow.planStatus, userRow.planExpiresAt)) {
      const [albumCount] = await db
        .select({ count: count() })
        .from(albumMembers)
        .where(and(eq(albumMembers.userId, userId), eq(albumMembers.role, 'owner')))
      const ownedAlbums = Number(albumCount?.count || 0)
      if (ownedAlbums >= 1) {
        return reply.status(403).send({
          error: 'premium_required',
          limit: 'max_albums',
          message: 'O plano Gratuito permite apenas 1 álbum. Assine Premium para criar álbuns ilimitados.',
          upgradeUrl: '/premium',
        })
      }
    }

    // If no collectionId provided, try to use the first/default collection
    let targetCollectionId = collectionId
    if (!targetCollectionId) {
      const [firstCollection] = await db.select().from(collections).limit(1)
      if (!firstCollection) {
        return reply.status(400).send({ error: 'No collection available. Run seed first.' })
      }
      targetCollectionId = firstCollection.id
    }

    const inviteCode = generateInviteCode()

    const isLimited = userRow ? !isUserPremium(userRow.planStatus, userRow.planExpiresAt) : false

    const [album] = await db
      .insert(albums)
      .values({
        name,
        collectionId: targetCollectionId,
        inviteCode,
        isLimited,
      })
      .returning()

    await db.insert(albumMembers).values({
      albumId: album.id,
      userId,
      role: 'owner',
    })

    // Initialize album_stickers with quantity=0 for main album and trackable extras.
    await initializeAlbumStickers(album.id, targetCollectionId)

    await recordAlbumEvent(album.id, userId, 'album_created', { name })

    return reply.status(201).send({ album })
  })

  // ── List my albums ──
  fastify.get('/', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const rows = await db
      .select({
        id: albums.id,
        collectionId: albums.collectionId,
        name: albums.name,
        inviteCode: albums.inviteCode,
        isPublic: albums.isPublic,
        createdAt: albums.createdAt,
        updatedAt: albums.updatedAt,
        role: albumMembers.role,
        obtained: sql<number>`count(case when ${albumStickers.quantity} >= 1 and ${albumStickers.stickerId} in (select id from stickers where collection_scope = 'MAIN_ALBUM') then 1 end)::int`,
        totalMain: sql<number>`count(case when ${albumStickers.stickerId} in (select id from stickers where collection_scope = 'MAIN_ALBUM') then 1 end)::int`,
        duplicates: sql<number>`coalesce(sum(case when ${albumStickers.quantity} >= 2 and ${albumStickers.stickerId} in (select id from stickers where collection_scope = 'MAIN_ALBUM') then ${albumStickers.quantity} - 1 else 0 end), 0)::int`,
      })
      .from(albumMembers)
      .innerJoin(albums, eq(albums.id, albumMembers.albumId))
      .leftJoin(albumStickers, eq(albumStickers.albumId, albums.id))
      .where(eq(albumMembers.userId, request.user!.id))
      .groupBy(
        albums.id,
        albums.collectionId,
        albums.name,
        albums.inviteCode,
        albums.isPublic,
        albums.createdAt,
        albums.updatedAt,
        albumMembers.role
      )

    if (rows.length === 0) {
      return reply.send({ albums: [] })
    }

    const result = rows.map((row) => ({
      id: row.id,
      collectionId: row.collectionId,
      name: row.name,
      inviteCode: row.inviteCode,
      isPublic: row.isPublic,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      role: row.role,
      progress: {
        obtained: row.obtained,
        totalMain: row.totalMain || 980,
        duplicates: row.duplicates,
        percent: row.totalMain > 0 ? Math.round((row.obtained / row.totalMain) * 100) : 0,
      },
    }))

    return reply.send({ albums: result })
  })

  // ── Get album details ──
  fastify.get('/:id', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    if (isNaN(albumId)) return reply.status(400).send({ error: 'Invalid album ID' })

    const [row] = await db
      .select({
        album: albums,
        role: albumMembers.role,
      })
      .from(albumMembers)
      .innerJoin(albums, eq(albums.id, albumMembers.albumId))
      .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, request.user!.id)))
      .limit(1)
    if (!row) return reply.status(403).send({ error: 'Not a member of this album' })

    return reply.send({ album: row.album, role: row.role })
  })

  // ── Rename album ──
  fastify.patch('/:id', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    if (isNaN(albumId)) return reply.status(400).send({ error: 'Invalid album ID' })

    const admin = await requireAlbumAdmin(request, reply, albumId)
    if (!admin) return

    const body = z.object({ name: z.string().min(1).max(100) }).safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid input', details: body.error.flatten() })
    }

    const [album] = await db
      .update(albums)
      .set({ name: body.data.name, updatedAt: new Date() })
      .where(eq(albums.id, albumId))
      .returning()

    return reply.send({ album })
  })

  // ── Delete album ──
  fastify.delete('/:id', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    if (isNaN(albumId)) return reply.status(400).send({ error: 'Invalid album ID' })

    const admin = await requireAlbumAdmin(request, reply, albumId)
    if (!admin) return

    await db.delete(albums).where(eq(albums.id, albumId))
    return reply.status(204).send()
  })

  // ── Generate invite code ──
  fastify.post('/:id/invite', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    if (isNaN(albumId)) return reply.status(400).send({ error: 'Invalid album ID' })

    const admin = await requireAlbumAdmin(request, reply, albumId)
    if (!admin) return

    // ── Paywall: limited albums can have max 2 members ──
    const [album] = await db.select().from(albums).where(eq(albums.id, albumId)).limit(1)
    if (album?.isLimited) {
      const [memberCount] = await db
        .select({ count: count() })
        .from(albumMembers)
        .where(eq(albumMembers.albumId, albumId))
      const totalMembers = Number(memberCount?.count || 0)
      if (totalMembers >= 2) {
        return reply.status(403).send({
          error: 'premium_required',
          limit: 'max_members',
          message: 'Este álbum gratuito já atingiu o limite de 2 membros.',
          upgradeUrl: '/premium',
        })
      }
    }

    const newCode = generateInviteCode()
    await db
      .update(albums)
      .set({ inviteCode: newCode, updatedAt: new Date() })
      .where(eq(albums.id, albumId))

    return reply.send({ inviteCode: newCode })
  })

  // ── Join album via invite code ──
  fastify.post('/join', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const body = joinAlbumSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid input', details: body.error.flatten() })
    }

    const { inviteCode } = body.data
    const userId = request.user!.id

    const [album] = await db
      .select()
      .from(albums)
      .where(eq(albums.inviteCode, inviteCode.toUpperCase()))
      .limit(1)

    if (!album) {
      return reply.status(404).send({ error: 'Invalid invite code' })
    }

    // Check if already a member
    const existing = await db
      .select()
      .from(albumMembers)
      .where(and(eq(albumMembers.albumId, album.id), eq(albumMembers.userId, userId)))
      .limit(1)

    if (existing.length > 0) {
      return reply.status(409).send({ error: 'Already a member of this album' })
    }

    // ── Paywall: limited albums can have max 2 members ──
    if (album.isLimited) {
      const [memberCount] = await db
        .select({ count: count() })
        .from(albumMembers)
        .where(eq(albumMembers.albumId, album.id))
      const totalMembers = Number(memberCount?.count || 0)
      if (totalMembers >= 2) {
        return reply.status(403).send({
          error: 'premium_required',
          limit: 'max_members',
          message: 'Este álbum gratuito já atingiu o limite de 2 membros.',
          upgradeUrl: '/premium',
        })
      }
    }

    await db.insert(albumMembers).values({
      albumId: album.id,
      userId,
      role: 'member',
    })

    await recordAlbumEvent(album.id, userId, 'member_joined', { userId })

    return reply.send({ album })
  })

  // ── List members ──
  fastify.get('/:id/members', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    if (isNaN(albumId)) return reply.status(400).send({ error: 'Invalid album ID' })

    const member = await requireAlbumMember(request, reply, albumId)
    if (!member) return

    const rows = await db
      .select({
        id: albumMembers.id,
        role: albumMembers.role,
        joinedAt: albumMembers.joinedAt,
        userId: users.id,
        userName: users.name,
        userEmail: users.email,
        userImage: users.image,
      })
      .from(albumMembers)
      .innerJoin(users, eq(albumMembers.userId, users.id))
      .where(eq(albumMembers.albumId, albumId))

    return reply.send({ members: rows })
  })

  // ── Remove member ──
  fastify.delete('/:id/members/:userId', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    const targetUserId = (request.params as { userId: string }).userId
    if (isNaN(albumId) || !targetUserId) {
      return reply.status(400).send({ error: 'Invalid IDs' })
    }

    const admin = await requireAlbumAdmin(request, reply, albumId)
    if (!admin) return

    // Cannot remove yourself if you're the owner (safety)
    if (targetUserId === request.user!.id && admin.role === 'owner') {
      return reply.status(403).send({ error: 'Owner cannot remove themselves' })
    }

    await db
      .delete(albumMembers)
      .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, targetUserId)))

    await recordAlbumEvent(albumId, request.user!.id, 'member_left', { removedUserId: targetUserId })

    return reply.status(204).send()
  })
}
