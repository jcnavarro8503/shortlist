import { type Db, getPool, transaction } from './db.ts'
import { explain, type Reason } from './messages.ts'
import { type Application, type Candidate, checkAdd, checkPresent, type Opening } from './rules.ts'

export type Recruiter = { id: string; name: string }
export type CandidateRow = Candidate & { reservedFor: string | null }

export type Profile = {
  candidate: Candidate
  applications: (Application & { blocked: Reason | null })[]
  openings: (Opening & { blocked: Reason | null })[]
}

export async function listRecruiters() {
  const { rows } = await getPool().query<Recruiter>('SELECT id, name FROM recruiters ORDER BY id')
  return rows
}

export async function listCandidates(search = '') {
  const { rows } = await getPool().query<CandidateRow>(
    `SELECT k.id, k.name, k.role, k.summary,
            (SELECT c.name
               FROM applications a JOIN clients c ON c.id = a.client_id
              WHERE a.candidate_id = k.id AND a.status = 'presented'
              LIMIT 1) AS "reservedFor"
       FROM candidates k
      WHERE strpos(lower(k.name || ' ' || k.role), lower($1)) > 0
      ORDER BY k.name`,
    // PostgreSQL text can't hold null characters.
    [search.replaceAll('\0', '').trim()],
  )
  return rows
}

const openingColumns = `
  json_build_object('id', o.id, 'title', o.title, 'status', o.status,
                    'clientId', c.id, 'clientName', c.name) AS opening`

export async function loadApplications(db: Db, candidateId: string) {
  const { rows } = await db.query<Application>(
    `SELECT a.id, a.status, r.name AS "addedBy", ${openingColumns}
       FROM applications a
       JOIN openings o ON o.id = a.opening_id
       JOIN clients c ON c.id = o.client_id
       LEFT JOIN recruiters r ON r.id = a.created_by
      WHERE a.candidate_id = $1
      ORDER BY a.created_at DESC, o.title, a.id`,
    [candidateId],
  )
  return rows
}

export async function loadOpenings(db: Db) {
  const { rows } = await db.query<{ opening: Opening }>(
    `SELECT ${openingColumns}
       FROM openings o JOIN clients c ON c.id = o.client_id
      ORDER BY o.title`,
  )
  return rows.map((row) => row.opening)
}

export async function getProfile(candidateId: string): Promise<Profile | null> {
  // One snapshot for the three queries, so the page never mixes two moments.
  return transaction(async (db) => {
    const { rows } = await db.query<Candidate>(
      'SELECT id, name, role, summary FROM candidates WHERE id = $1',
      [candidateId],
    )
    const candidate = rows[0]
    if (!candidate) return null

    const applications = await loadApplications(db, candidateId)
    const openings = await loadOpenings(db)

    return {
      candidate,
      applications: applications.map((application) => {
        const block =
          application.status === 'draft' ? checkPresent(application, candidate, applications) : null
        return { ...application, blocked: block && explain('present', block, candidate.name) }
      }),
      openings: openings.map((opening) => {
        const block = checkAdd(opening, applications)
        return { ...opening, blocked: block && explain('add', block, candidate.name) }
      }),
    }
  }, 'ISOLATION LEVEL REPEATABLE READ READ ONLY')
}
