import { setTimeout as sleep } from 'node:timers/promises'
import { getPool } from '../src/lib/db.ts'
import { setUpDatabase } from '../src/lib/sample-data.ts'

const ATTEMPTS = 30

// The database may still be starting, for example on the first deploy.
for (let attempt = 1; ; attempt++) {
  try {
    await setUpDatabase()
    break
  } catch (error) {
    if (attempt === ATTEMPTS) throw error
    console.log(`Database not ready (${(error as Error).message || 'no answer'}), retrying...`)
    await sleep(1000)
  }
}

await getPool().end()
console.log('Database ready.')
