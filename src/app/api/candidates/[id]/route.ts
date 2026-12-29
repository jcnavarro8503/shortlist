import { updateSummary } from '../../../../lib/applications.ts'
import { MAX_SUMMARY } from '../../../../lib/constants.ts'
import { BadRequestError, NotFoundError } from '../../../../lib/errors.ts'
import { readFields, respond } from '../../../../lib/http.ts'
import { getProfile } from '../../../../lib/queries.ts'

type Context = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: Context) {
  return respond(async () => {
    const profile = await getProfile((await params).id)
    if (!profile) throw new NotFoundError('This candidate no longer exists.')
    return profile
  })
}

export async function PATCH(request: Request, { params }: Context) {
  return respond(async () => {
    const { summary } = await readFields(request, 'summary')
    if (summary.length > MAX_SUMMARY) {
      throw new BadRequestError(`Keep the summary under ${MAX_SUMMARY} characters.`)
    }
    await updateSummary((await params).id, summary)
  })
}
