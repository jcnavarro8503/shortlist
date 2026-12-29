import { respond } from '../../../lib/http.ts'
import { resetSampleData } from '../../../lib/sample-data.ts'

export async function POST() {
  return respond(resetSampleData)
}
