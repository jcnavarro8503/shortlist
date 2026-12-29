import { getPool } from '../src/lib/db.ts'
import { resetSampleData } from '../src/lib/sample-data.ts'

await resetSampleData()
await getPool().end()
console.log('Sample data restored.')
