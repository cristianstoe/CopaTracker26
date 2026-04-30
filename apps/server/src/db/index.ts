import { execFile, spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { promisify } from 'util'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '../lib/env.js'
import { trackDbQuery } from '../lib/request-metrics.js'
import * as schema from './schema.js'

const execFileAsync = promisify(execFile)

const useSsl = env.DATABASE_SSL || env.DATABASE_URL.includes('sslmode=require')

const rawClient = postgres(env.DATABASE_URL, {
  max: env.DATABASE_POOL_SIZE,
  prepare: false,
  ssl: useSsl ? 'require' : false,
})

export const client = instrumentPostgresClient(rawClient)
export const db = drizzle(client, { schema })

export async function closeDb() {
  await client.end()
}

export async function backupDatabase(destinationPath: string): Promise<void> {
  const dir = path.dirname(destinationPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  if (await commandExists('pg_dump')) {
    await execFileAsync('pg_dump', [
      env.DATABASE_URL,
      '--format=custom',
      '--no-owner',
      '--no-privileges',
      '--file',
      destinationPath,
    ], { env: process.env })
    return
  }

  const url = new URL(env.DATABASE_URL)
  const isLocalDocker = ['127.0.0.1', 'localhost'].includes(url.hostname)
  if (!isLocalDocker || !(await commandExists('docker'))) {
    throw new Error('pg_dump is required for remote PostgreSQL backups. Install postgresql-client or use managed provider backups.')
  }

  const database = url.pathname.replace(/^\//, '')
  const username = decodeURIComponent(url.username || 'copatracker26')
  await dockerPgDump(destinationPath, username, database)
}

// Re-export schema for convenience
export * from './schema.js'

async function commandExists(command: string): Promise<boolean> {
  try {
    await execFileAsync(command, ['--version'])
    return true
  } catch {
    return false
  }
}

async function dockerPgDump(destinationPath: string, username: string, database: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(destinationPath)
    const child = spawn('docker', [
      'compose',
      'exec',
      '-T',
      'postgres',
      'pg_dump',
      '-U',
      username,
      '-d',
      database,
      '--format=custom',
      '--no-owner',
      '--no-privileges',
    ], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stderr = ''
    child.stdout.pipe(output)
    child.stderr.on('data', chunk => {
      stderr += chunk.toString()
    })
    child.on('error', reject)
    output.on('error', reject)
    child.on('close', code => {
      output.close()
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(stderr || `docker pg_dump exited with code ${code}`))
      }
    })
  })
}

function instrumentPostgresClient<T extends ReturnType<typeof postgres>>(sql: T): T {
  return new Proxy(sql, {
    apply(target, thisArg, argArray) {
      return trackQueryResult('<tagged query>', Reflect.apply(target, thisArg, argArray))
    },
    get(target, prop, receiver) {
      if (prop === 'unsafe') {
        return (query: string, parameters?: unknown[], options?: unknown) =>
          trackQueryResult(query, target.unsafe(query, parameters as any, options as any))
      }

      if (prop === 'begin' || prop === 'savepoint') {
        return (...args: unknown[]) => {
          const callbackIndex = args.findIndex(arg => typeof arg === 'function')
          if (callbackIndex >= 0) {
            const callback = args[callbackIndex] as Function
            args[callbackIndex] = (transactionClient: unknown) =>
              callback(instrumentPostgresClient(transactionClient as ReturnType<typeof postgres>))
          }
          return (target as any)[prop](...args)
        }
      }

      return Reflect.get(target, prop, receiver)
    },
  }) as T
}

function trackQueryResult<T extends object>(sql: string, query: T): T {
  let recorded = false

  const recordOnce = <R>(run: () => R): R => {
    if (recorded) return run()
    recorded = true
    return trackDbQuery(sql, run)
  }

  return new Proxy(query, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver)

      if (prop === 'then' || prop === 'catch' || prop === 'finally') {
        return (...args: unknown[]) => recordOnce(() => (value as Function).apply(target, args))
      }

      if (typeof value !== 'function') return value

      return (...args: unknown[]) => {
        const result = value.apply(target, args)
        if (result && typeof result === 'object') {
          return trackQueryResult(sql, result)
        }
        return result
      }
    },
  })
}
