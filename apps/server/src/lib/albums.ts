import { randomBytes } from 'crypto'
import { db } from '../db/index.js'
import { albums, albumMembers } from '../db/schema.js'
import { eq, and } from 'drizzle-orm'
import type { FastifyRequest, FastifyReply } from 'fastify'

export function generateInviteCode(): string {
  return randomBytes(4).toString('hex').toUpperCase()
}

export async function getAlbumMembership(albumId: number, userId: number) {
  const [member] = await db
    .select()
    .from(albumMembers)
    .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, userId)))
    .limit(1)
  return member || null
}

export async function requireAlbumMember(request: FastifyRequest, reply: FastifyReply, albumId: number) {
  if (!request.user) {
    reply.status(401).send({ error: 'Unauthorized' })
    return null
  }
  const member = await getAlbumMembership(albumId, request.user.id)
  if (!member) {
    reply.status(403).send({ error: 'Not a member of this album' })
    return null
  }
  return member
}

export async function requireAlbumAdmin(request: FastifyRequest, reply: FastifyReply, albumId: number) {
  const member = await requireAlbumMember(request, reply, albumId)
  if (!member) return null
  if (member.role !== 'owner' && member.role !== 'admin') {
    reply.status(403).send({ error: 'Admin required' })
    return null
  }
  return member
}
