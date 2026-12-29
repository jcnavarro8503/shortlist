import { getPool } from './db.ts'
import { BadRequestError, NotFoundError, RuleError } from './errors.ts'

// Runs a route and turns the errors we expect into { code, message } responses.
export async function respond(work: () => Promise<unknown>, status = 200) {
  try {
    return Response.json((await work()) ?? { ok: true }, { status })
  } catch (error) {
    if (error instanceof RuleError) return Response.json(error.reason, { status: 409 })
    if (error instanceof NotFoundError) return failure(404, 'NOT_FOUND', error.message)
    if (error instanceof BadRequestError) return failure(400, 'BAD_REQUEST', error.message)
    if (isMalformedValue(error)) return failure(400, 'BAD_REQUEST', 'That request is not valid.')

    console.error(error)
    return failure(500, 'UNEXPECTED', 'Something went wrong. Please try again.')
  }
}

// PostgreSQL couldn't read a value: an id that isn't a UUID, or text with a null character.
function isMalformedValue(error: unknown) {
  const { code } = error as { code?: string }
  return code === '22P02' || code === '22021'
}

function failure(status: number, code: string, message: string) {
  return Response.json({ code, message }, { status })
}

// Reads a JSON body and checks that the given fields are text.
export async function readFields<Field extends string>(request: Request, ...fields: Field[]) {
  const body = await request.json().catch(() => null)
  for (const field of fields) {
    if (typeof body?.[field] !== 'string') throw new BadRequestError(`"${field}" must be text.`)
  }
  return body as Record<Field, string>
}

export async function requireRecruiter(id: string) {
  const { rowCount } = await getPool().query('SELECT 1 FROM recruiters WHERE id = $1', [id])
  if (rowCount === 0) throw new BadRequestError('Choose a recruiter from the menu.')
}
