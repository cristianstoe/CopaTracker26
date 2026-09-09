import { readFileSync, existsSync } from 'node:fs'

const envFile = process.env.COPA_SERVER_ENV_FILE || '/etc/copatracker26/server.env'

function loadEnvFile(path: string) {
  if (!existsSync(path)) return

  let content = ''
  try {
    content = readFileSync(path, 'utf8')
  } catch {
    return
  }
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/)
    if (!match) continue
    const [, key, rawValue] = match
    if (process.env[key]) continue
    process.env[key] = rawValue.replace(/^['"]|['"]$/g, '')
  }
}

loadEnvFile(envFile)

async function main() {
  const pixelId = process.env.TIKTOK_PIXEL_ID || process.env.VITE_TIKTOK_PIXEL_ID
  const accessToken = process.env.TIKTOK_ACCESS_TOKEN
  const testEventCode = process.env.TIKTOK_TEST_EVENT_CODE || 'TEST73132'

  if (!pixelId) {
    throw new Error('Missing TIKTOK_PIXEL_ID or VITE_TIKTOK_PIXEL_ID')
  }

  if (!accessToken) {
    throw new Error('Missing TIKTOK_ACCESS_TOKEN. Generate it in TikTok Events Manager > Data source settings.')
  }

  const eventId = `ct26-server-test-${Date.now()}`

  const payload = {
    event_source: 'web',
    event_source_id: pixelId,
    test_event_code: testEventCode,
    data: [
      {
        event: 'ViewContent',
        event_id: eventId,
        event_time: Math.floor(Date.now() / 1000),
        page: {
          url: 'https://copatracker.app/landing',
          referrer: 'https://copatracker.app',
        },
        properties: {
          contents: [
            {
              content_id: 'copatracker26',
              content_type: 'product',
              content_name: 'CopaTracker26 Events API Test',
            },
        ],
        content_type: 'product',
      },
      },
    ],
  }

  const response = await fetch('https://business-api.tiktok.com/open_api/v1.3/event/track/', {
    method: 'POST',
    headers: {
      'Access-Token': accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const body = await response.json().catch(async () => ({ raw: await response.text() }))

  console.log(JSON.stringify({ status: response.status, eventId, body }, null, 2))

  if (!response.ok) {
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
