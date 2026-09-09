import type { FastifyInstance } from 'fastify'
import fs from 'fs'
import path from 'path'
import { db } from '../db/index.js'
import {
  users,
  albums,
  albumMembers,
  albumEvents,
  albumStickers,
  payments,
  subscriptions,
  plans,
} from '../db/schema.js'
import { eq, desc, sql, count, gte, and, isNotNull } from 'drizzle-orm'
import { env } from '../lib/env.js'
import { backupDatabase } from '../db/index.js'
import { requireAuth, requireAdmin } from '../plugins/auth.js'

function getBackupDir(): string {
  return env.BACKUP_DIR
}

export async function adminRoutes(app: FastifyInstance) {
  // ─── Check admin status (lightweight, for UI) ───
  app.get('/check', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const isAdmin = env.ADMIN_EMAILS.includes(request.user!.email)
    return { isAdmin }
  })

  // ─── Stats gerais ───
  app.get('/stats', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekAgo = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthAgo = new Date(todayStart.getTime() - 30 * 24 * 60 * 60 * 1000)

    const [
      totalUsers,
      usersToday,
      usersWeek,
      usersMonth,
      totalAlbums,
      albumsToday,
      totalEvents,
      eventsToday,
      eventsWeek,
      premiumUsers,
      totalPayments,
      totalRevenue,
    ] = await Promise.all([
      db.select({ count: count() }).from(users).then(r => r[0].count),
      db.select({ count: count() }).from(users).where(gte(users.createdAt, todayStart)).then(r => r[0].count),
      db.select({ count: count() }).from(users).where(gte(users.createdAt, weekAgo)).then(r => r[0].count),
      db.select({ count: count() }).from(users).where(gte(users.createdAt, monthAgo)).then(r => r[0].count),
      db.select({ count: count() }).from(albums).then(r => r[0].count),
      db.select({ count: count() }).from(albums).where(gte(albums.createdAt, todayStart)).then(r => r[0].count),
      db.select({ count: count() }).from(albumEvents).then(r => r[0].count),
      db.select({ count: count() }).from(albumEvents).where(gte(albumEvents.createdAt, todayStart)).then(r => r[0].count),
      db.select({ count: count() }).from(albumEvents).where(gte(albumEvents.createdAt, weekAgo)).then(r => r[0].count),
      db.select({ count: count() }).from(users).where(eq(users.planStatus, 'premium')).then(r => r[0].count),
      db.select({ count: count() }).from(payments).then(r => r[0].count),
      db.select({ total: sql<number>`COALESCE(SUM(${payments.amountCents}), 0)` }).from(payments).where(eq(payments.status, 'approved')).then(r => r[0].total),
    ])

    return {
      users: {
        total: totalUsers,
        today: usersToday,
        thisWeek: usersWeek,
        thisMonth: usersMonth,
        premium: premiumUsers,
        premiumRate: totalUsers > 0 ? Math.round((premiumUsers / totalUsers) * 1000) / 10 : 0,
      },
      albums: {
        total: totalAlbums,
        today: albumsToday,
      },
      events: {
        total: totalEvents,
        today: eventsToday,
        thisWeek: eventsWeek,
      },
      payments: {
        total: totalPayments,
        revenueCents: totalRevenue,
        revenueFormatted: `R$ ${(totalRevenue / 100).toFixed(2)}`,
      },
    }
  })

  // ─── Timeline de novos usuários ───
  app.get('/stats/users-timeline', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const days = Math.min(90, Number((request.query as any).days || 30))
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const rows = await db
      .select({
        date: sql<string>`DATE(${users.createdAt})`,
        count: sql<number>`COUNT(*)`,
      })
      .from(users)
      .where(gte(users.createdAt, since))
      .groupBy(sql`DATE(${users.createdAt})`)
      .orderBy(sql`DATE(${users.createdAt})`)

    return { timeline: rows.map(r => ({ date: r.date, count: Number(r.count) })) }
  })

  // ─── Timeline de eventos ───
  app.get('/stats/events-timeline', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const days = Math.min(90, Number((request.query as any).days || 30))
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const rows = await db
      .select({
        date: sql<string>`DATE(${albumEvents.createdAt})`,
        count: sql<number>`COUNT(*)`,
      })
      .from(albumEvents)
      .where(gte(albumEvents.createdAt, since))
      .groupBy(sql`DATE(${albumEvents.createdAt})`)
      .orderBy(sql`DATE(${albumEvents.createdAt})`)

    return { timeline: rows.map(r => ({ date: r.date, count: Number(r.count) })) }
  })

  // ─── Lista de usuários ───
  app.get('/users', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const limit = Math.min(100, Math.max(1, Number((request.query as any).limit || 50)))
    const offset = Math.max(0, Number((request.query as any).offset || 0))

    const userList = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        planStatus: users.planStatus,
        createdAt: users.createdAt,
        lastActiveAt: users.lastActiveAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset)

    const total = await db.select({ count: count() }).from(users).then(r => r[0].count)

    return { users: userList, total }
  })

  // ─── Detalhes de um usuário ───
  app.get('/users/:id', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const userId = (request.params as any).id as string

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
    if (!user) return reply.status(404).send({ error: 'User not found' })

    const userAlbums = await db
      .select({
        albumId: albumMembers.albumId,
        role: albumMembers.role,
        joinedAt: albumMembers.joinedAt,
      })
      .from(albumMembers)
      .where(eq(albumMembers.userId, userId))

    const userEvents = await db
      .select({ count: count() })
      .from(albumEvents)
      .where(eq(albumEvents.userId, userId))
      .then(r => r[0].count)

    const userPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, userId))
      .orderBy(desc(payments.createdAt))

    return {
      user,
      albums: userAlbums,
      eventCount: userEvents,
      payments: userPayments,
    }
  })

  // ─── Lista de álbuns ───
  app.get('/albums', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const limit = Math.min(100, Math.max(1, Number((request.query as any).limit || 50)))
    const offset = Math.max(0, Number((request.query as any).offset || 0))

    const albumList = await db
      .select({
        id: albums.id,
        name: albums.name,
        inviteCode: albums.inviteCode,
        isPublic: albums.isPublic,
        createdAt: albums.createdAt,
        memberCount: sql<number>`(SELECT COUNT(*) FROM ${albumMembers} WHERE ${albumMembers.albumId} = ${albums.id})`,
        eventCount: sql<number>`(SELECT COUNT(*) FROM ${albumEvents} WHERE ${albumEvents.albumId} = ${albums.id})`,
      })
      .from(albums)
      .orderBy(desc(albums.createdAt))
      .limit(limit)
      .offset(offset)

    const total = await db.select({ count: count() }).from(albums).then(r => r[0].count)

    return { albums: albumList, total }
  })

  // ─── Eventos globais ───
  app.get('/events', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const limit = Math.min(200, Math.max(1, Number((request.query as any).limit || 100)))
    const offset = Math.max(0, Number((request.query as any).offset || 0))

    const events = await db
      .select({
        id: albumEvents.id,
        albumId: albumEvents.albumId,
        userId: albumEvents.userId,
        type: albumEvents.type,
        payload: albumEvents.payload,
        createdAt: albumEvents.createdAt,
        userName: users.name,
      })
      .from(albumEvents)
      .leftJoin(users, eq(users.id, albumEvents.userId))
      .orderBy(desc(albumEvents.createdAt))
      .limit(limit)
      .offset(offset)

    return {
      events: events.map(e => ({
        id: e.id,
        albumId: e.albumId,
        userId: e.userId,
        userName: e.userName,
        type: e.type,
        payload: e.payload ? JSON.parse(e.payload) : null,
        createdAt: e.createdAt,
      })),
    }
  })

  // ─── Resumo financeiro ───
  app.get('/payments', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const approved = await db
      .select({
        count: count(),
        totalCents: sql<number>`COALESCE(SUM(${payments.amountCents}), 0)`,
      })
      .from(payments)
      .where(eq(payments.status, 'approved'))
      .then(r => r[0])

    const pending = await db
      .select({ count: count() })
      .from(payments)
      .where(eq(payments.status, 'pending'))
      .then(r => r[0].count)

    const recentPayments = await db
      .select({
        id: payments.id,
        amountCents: payments.amountCents,
        status: payments.status,
        createdAt: payments.createdAt,
        userName: users.name,
      })
      .from(payments)
      .leftJoin(users, eq(users.id, payments.userId))
      .orderBy(desc(payments.createdAt))
      .limit(20)

    const subs = await db
      .select({
        status: subscriptions.status,
        count: sql<number>`COUNT(*)`,
      })
      .from(subscriptions)
      .groupBy(subscriptions.status)

    return {
      summary: {
        approvedCount: approved.count,
        approvedRevenueCents: approved.totalCents,
        approvedRevenueFormatted: `R$ ${(approved.totalCents / 100).toFixed(2)}`,
        pendingCount: pending,
      },
      subscriptions: subs.map(s => ({ status: s.status, count: Number(s.count) })),
      recent: recentPayments,
    }
  })

  // ─── Top usuários ativos ───
  app.get('/top-users', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const limit = Math.min(50, Math.max(1, Number((request.query as any).limit || 10)))
    const days = Math.min(90, Number((request.query as any).days || 7))
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const topUsers = await db
      .select({
        userId: albumEvents.userId,
        name: users.name,
        email: users.email,
        planStatus: users.planStatus,
        eventCount: sql<number>`COUNT(*)`,
      })
      .from(albumEvents)
      .leftJoin(users, eq(users.id, albumEvents.userId))
      .where(gte(albumEvents.createdAt, since))
      .groupBy(albumEvents.userId, users.name, users.email, users.planStatus)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(limit)

    return { users: topUsers.map(u => ({ ...u, eventCount: Number(u.eventCount) })) }
  })

  // ─── Health detalhado ───
  app.get('/health', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const [
      userCount,
      albumCount,
      stickerCount,
      eventCount,
      paymentCount,
    ] = await Promise.all([
      db.select({ count: count() }).from(users).then(r => r[0].count),
      db.select({ count: count() }).from(albums).then(r => r[0].count),
      db.select({ count: count() }).from(albumStickers).then(r => r[0].count),
      db.select({ count: count() }).from(albumEvents).then(r => r[0].count),
      db.select({ count: count() }).from(payments).then(r => r[0].count),
    ])

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      database: {
        users: userCount,
        albums: albumCount,
        albumStickers: stickerCount,
        events: eventCount,
        payments: paymentCount,
      },
    }
  })

  // ─── Backup manual ───
  app.post('/backup', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const backupDir = getBackupDir()
    const now = new Date()
    const timestamp = now.toISOString().replace(/[:T]/g, '-').split('.')[0]
    const filename = `copatracker26-${timestamp}.dump`
    const destination = path.join(backupDir, filename)

    try {
      await backupDatabase(destination)
      return { success: true, file: filename, path: destination }
    } catch (err: any) {
      return reply.status(500).send({ error: 'backup_failed', message: err.message })
    }
  })

  // ─── Listar backups ───
  app.get('/backups', async (request, reply) => {
    if (!requireAdmin(request, reply)) return

    const backupDir = getBackupDir()
    if (!fs.existsSync(backupDir)) {
      return { backups: [] }
    }

    const files = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.dump') || f.endsWith('.sql'))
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
