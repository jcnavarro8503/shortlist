import { addToOpening } from '../../../lib/applications.ts'
import { readFields, requireRecruiter, respond } from '../../../lib/http.ts'

export async function POST(request: Request) {
  return respond(async () => {
    const body = await readFields(request, 'candidateId', 'openingId', 'recruiterId')
    await requireRecruiter(body.recruiterId)
    return addToOpening(body.candidateId, body.openingId, body.recruiterId)
  }, 201)
}
