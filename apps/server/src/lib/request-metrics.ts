import { AsyncLocalStorage } from 'async_hooks'
import { performance } from 'perf_hooks'
import type { FastifyInstance, FastifyRequest } from 'fastify'

interface QueryMetric {
  sql: string
  ms: number
}

export interface RequestMetrics {
  start: number
  dbQueries: number
  dbMs: number
  responseBytes: number | null
  queries: QueryMetric[]
}

const requestMetrics = new AsyncLocalStorage<RequestMetrics>()

export function createRequestMetrics(): RequestMetrics {
  return {
    start: performance.now(),
    dbQueries: 0,
    dbMs: 0,
    responseBytes: null,
    queries: [],
  }
}

export function enterRequestMetrics(metrics: RequestMetrics) {
  requestMetrics.enterWith(metrics)
}

export function getRequestMetrics() {
  return requestMetrics.getStore()
}

export function trackDbQuery<T>(sql: string, run: () => T): T {
  const metrics = getRequestMetrics()
  if (!metrics) return run()

  metrics.dbQueries += 1
  const start = performance.now()

  try {
    const result = run()
    if (isPromiseLike(result)) {
      return result.finally(() => recordDbQuery(metrics, sql, start)) as T
    }

    recordDbQuery(metrics, sql, start)
    return result
  } catch (error) {
    recordDbQuery(metrics, sql, start)
    throw error
  }
}

export function registerRequestMetrics(app: FastifyInstance) {
  app.addHook('onRequest', (request, _reply, done) => {
    const metrics = createRequestMetrics()
    ;(request as FastifyRequest & { metrics?: RequestMetrics }).metrics = metrics
    enterRequestMetrics(metrics)
    done()
  })

  app.addHook('onSend', (request, _reply, payload, done) => {
    const metrics = getMetricsFromRequest(request)
    if (metrics) {
      metrics.responseBytes = getPayloadBytes(payload)
    }
    done(null, payload)
  })

  app.addHook('onResponse', (request, reply) => {
    const metrics = getMetricsFromRequest(request)
    if (!metrics) return

    const totalMs = performance.now() - metrics.start
    const queries = metrics.queries.slice(0, 20)
    const slowestQueries = metrics.queries
      .slice()
      .sort((a, b) => b.ms - a.ms)
      .slice(0, 5)

    request.log.warn({
      method: request.method,
      url: request.url,
      route: request.routeOptions.url,
      statusCode: reply.statusCode,
      totalMs: roundMs(totalMs),
      dbQueries: metrics.dbQueries,
      dbMs: roundMs(metrics.dbMs),
      responseBytes: metrics.responseBytes,
      queries,
      queryLogTruncated: metrics.queries.length > queries.length,
      slowestQueries,
    }, 'request performance')
  })
}

function getMetricsFromRequest(request: FastifyRequest) {
  return (request as FastifyRequest & { metrics?: RequestMetrics }).metrics ?? getRequestMetrics()
}

function recordDbQuery(metrics: RequestMetrics, sql: string, start: number) {
  const ms = performance.now() - start
  metrics.dbMs += ms
  metrics.queries.push({
    sql: summarizeSql(sql),
    ms: roundMs(ms),
  })
}

function getPayloadBytes(payload: unknown): number | null {
  if (payload == null) return 0
  if (typeof payload === 'string') return Buffer.byteLength(payload)
  if (Buffer.isBuffer(payload)) return payload.byteLength
  return null
}

function isPromiseLike<T>(value: T | PromiseLike<T>): value is PromiseLike<T> & { finally: (onFinally: () => void) => PromiseLike<T> } {
  return Boolean(value && typeof (value as any).then === 'function' && typeof (value as any).finally === 'function')
}

function summarizeSql(sql: string) {
  return sql
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220)
}

function roundMs(ms: number) {
  return Math.round(ms * 10) / 10
}
