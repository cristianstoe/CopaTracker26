import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/index.js'
import { albums, albumMembers, collections, users } from '../db/schema.js'
import { eq, and, inArray } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'
import { generateInviteCode, requireAlbumMember, requireAlbumAdmin } from '../lib/albums.js'
import { initializeAlbumStickers, recordAlbumEvent } from '../lib/stickers.js'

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

    const [album] = await db
      .insert(albums)
      .values({
        name,
        collectionId: targetCollectionId,
        inviteCode,
      })
      .returning()

    await db.insert(albumMembers).values({
      albumId: album.id,
      userId,
      role: 'owner',
    })

    // Initialize album_stickers with quantity=0 for all MAIN_ALBUM stickers
    await initializeAlbumStickers(album.id)

    recordAlbumEvent(album.id, userId, 'album_created', { name })

    return reply.status(201).send({ album })
  })

  // ── List my albums ──
  fastify.get('/', async (request, reply) => {
    if (!requireAuth(request, reply)) return

    const memberships = await db
      .select({ albumId: albumMembers.albumId, role: albumMembers.role })
      .from(albumMembers)
      .where(eq(albumMembers.userId, request.user!.id))

    if (memberships.length === 0) {
      return reply.send({ albums: [] })
    }

    const albumIds = memberships.map((m) => m.albumId)
    const albumList = await db
      .select()
      .from(albums)
      .where(inArray(albums.id, albumIds))

    const result = albumList.map((a) => ({
      ...a,
      role: memberships.find((m) => m.albumId === a.id)?.role,
    }))

    return reply.send({ albums: result })
  })

  // ── Get album details ──
  fastify.get('/:id', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as { id: string }).id)
    if (isNaN(albumId)) return reply.status(400).send({ error: 'Invalid album ID' })

    const member = await requireAlbumMember(request, reply, albumId)
    if (!member) return

    const [album] = await db.select().from(albums).where(eq(albums.id, albumId)).limit(1)
    if (!album) return reply.status(404).send({ error: 'Album not found' })

    return reply.send({ album, role: member.role })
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

    await db.insert(albumMembers).values({
      albumId: album.id,
      userId,
      role: 'member',
    })

    recordAlbumEvent(album.id, userId, 'member_joined', { userId })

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
    const targetUserId = Number((request.params as { userId: string }).userId)
    if (isNaN(albumId) || isNaN(targetUserId)) {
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

    recordAlbumEvent(albumId, request.user!.id, 'member_left', { removedUserId: targetUserId })

    return reply.status(204).send()
  })
}
