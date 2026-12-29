import type pg from 'pg'
import { getPool, transaction } from './db.ts'
import { NotFoundError, RuleError } from './errors.ts'
import { type Action, explain } from './messages.ts'
import { loadApplications, loadOpenings } from './queries.ts'
import {
  type Application,
  type Block,
  type Candidate,
  checkAdd,
  checkPresent,
  checkWithdraw,
} from './rules.ts'

export async function addToOpening(candidateId: string, openingId: string, recruiterId: string) {
  return withLockedCandidate(candidateId, async (db, candidate, applications) => {
    const opening = (await loadOpenings(db)).find((o) => o.id === openingId)
    if (!opening) throw new NotFoundError('This opening no longer exists.')

    rejectIf('add', checkAdd(opening, applications), candidate)

    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO applications (candidate_id, opening_id, client_id, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $4)
       RETURNING id`,
      [candidateId, opening.id, opening.clientId, recruiterId],
    )
    return { id: rows[0]!.id }
  })
}

export async function presentApplication(applicationId: string, recruiterId: string) {
  return withLockedApplication(applicationId, async (db, application, candidate, applications) => {
    rejectIf('present', checkPresent(application, candidate, applications), candidate)
    await setStatus(db, applicationId, 'presented', recruiterId)
  })
}

export async function withdrawApplication(applicationId: string, recruiterId: string) {
  return withLockedApplication(applicationId, async (db, application, candidate) => {
    rejectIf('withdraw', checkWithdraw(application), candidate)
    await setStatus(db, applicationId, 'withdrawn', recruiterId)
  })
}

export async function updateSummary(candidateId: string, summary: string) {
  const result = await getPool().query('UPDATE candidates SET summary = $2 WHERE id = $1', [
    candidateId,
    summary.trim(),
  ])
  if (result.rowCount === 0) throw new NotFoundError('This candidate no longer exists.')
}

// Every rule is about a single candidate, so changes to the same candidate go one
// at a time. Applications are read after the lock is granted: by then, whatever the
// previous recruiter did is committed and visible.
async function withLockedCandidate<T>(
  candidateId: string,
  work: (db: pg.PoolClient, candidate: Candidate, applications: Application[]) => Promise<T>,
): Promise<T> {
  const attempt = () =>
    transaction(async (db) => {
      const { rows } = await db.query<Candidate>(
        'SELECT id, name, role, summary FROM candidates WHERE id = $1 FOR UPDATE',
        [candidateId],
      )
      const candidate = rows[0]
      if (!candidate) throw new NotFoundError('This candidate no longer exists.')

      return work(db, candidate, await loadApplications(db, candidateId))
    })

  try {
    return await attempt()
  } catch (error) {
    if (!brokeRuleConstraint(error)) throw error
    // Only possible if something changed the data without taking the lock. The second
    // attempt sees that change, so the recruiter gets the real reason.
    console.error('A database constraint stopped a change the rules allowed', error)
    return attempt()
  }
}

function brokeRuleConstraint(error: unknown) {
  const { constraint } = error as pg.DatabaseError
  return constraint === 'one_active_per_opening' || constraint === 'one_client_at_a_time'
}

async function withLockedApplication(
  applicationId: string,
  work: (
    db: pg.PoolClient,
    application: Application,
    candidate: Candidate,
    applications: Application[],
  ) => Promise<void>,
) {
  // An application never changes candidate, so this can be read before locking.
  const { rows } = await getPool().query<{ candidate_id: string }>(
    'SELECT candidate_id FROM applications WHERE id = $1',
    [applicationId],
  )
  if (!rows[0]) throw new NotFoundError('This application no longer exists.')

  await withLockedCandidate(rows[0].candidate_id, async (db, candidate, applications) => {
    const application = applications.find((a) => a.id === applicationId)
    if (!application) throw new NotFoundError('This application no longer exists.')
    await work(db, application, candidate, applications)
  })
}

async function setStatus(
  db: pg.PoolClient,
  applicationId: string,
  status: 'presented' | 'withdrawn',
  recruiterId: string,
) {
  await db.query(
    'UPDATE applications SET status = $2, updated_by = $3, updated_at = now() WHERE id = $1',
    [applicationId, status, recruiterId],
  )
}

function rejectIf(action: Action, block: Block | null, candidate: Candidate) {
  if (block) throw new RuleError(explain(action, block, candidate.name))
}
