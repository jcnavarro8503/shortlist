import { getPool } from '../../../lib/db.ts'
import { respond } from '../../../lib/http.ts'

export const dynamic = 'force-dynamic'

export async function GET() {
  return respond(async () => {
    await getPool().query('SELECT 1')
  })
}
