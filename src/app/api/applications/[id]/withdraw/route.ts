import { withdrawApplication } from '../../../../../lib/applications.ts'
import { readFields, requireRecruiter, respond } from '../../../../../lib/http.ts'

type Context = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Context) {
  return respond(async () => {
    const { id } = await params
    const { recruiterId } = await readFields(request, 'recruiterId')
    await requireRecruiter(recruiterId)
    await withdrawApplication(id, recruiterId)
  })
}
