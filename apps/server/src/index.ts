import 'dotenv/config'
import { buildApp } from './app.js'
import { validateEnv, env } from './lib/env.js'

validateEnv()

const app = buildApp()

const host = env.NODE_ENV === 'production' ? '127.0.0.1' : '0.0.0.0'

app.listen({ port: env.PORT, host }, (err, address) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  app.log.info(`Server listening at ${address}`)
})
