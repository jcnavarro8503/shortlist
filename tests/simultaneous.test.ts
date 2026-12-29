// Two recruiters acting at the same moment.
import type pg from 'pg'
import { expect, test, vi } from 'vitest'
import { getPool } from '../src/lib/db.ts'
import {
  add,
  applicationId,
  applicationsTo,
  DANA,
  LUCIA,
  NALEDI,
  OMAR,
  PETER,
  present,
  profileOf,
  SALES_REP,
  saveSummary,
  SUPPORT_AGENT,
  SUPPORT_ENGINEER,
  useSampleData,
  withdraw,
} from './helpers.ts'

useSampleData()

const statuses = (results: { status: number }[]) => results.map((r) => r.status).sort()

async function countPresented(candidateId: string) {
  const { applications } = await profileOf(candidateId)
  return applications.filter((a) => a.status === 'presented').length
}

// Resolves when this many queries are stuck behind someone else's lock.
async function waitUntilBlocked(count: number) {
  await vi.waitFor(async () => {
    const { rows } = await getPool().query(
      `SELECT count(*)::int AS blocked FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'`,
    )
    expect(rows[0].blocked).toBe(count)
  }, 3000)
}

// Plays a recruiter who is halfway through a change: it's made, but not committed yet.
async function whileUncommitted(
  change: (db: pg.PoolClient) => Promise<unknown>,
  during: () => Promise<void>,
) {
  const db = await getPool().connect()
  try {
    await db.query('BEGIN')
    await change(db)
    await during()
    await db.query('COMMIT')
  } finally {
    await db.query('ROLLBACK')
    db.release()
  }
}

const lockCandidate = (db: pg.PoolClient, id: string) =>
  db.query('SELECT 1 FROM candidates WHERE id = $1 FOR UPDATE', [id])

test('8. only one of two simultaneous presentations succeeds', async () => {
  const support = await applicationId(PETER, SUPPORT_AGENT)
  const sales = await applicationId(PETER, SALES_REP)

  const results = await Promise.all([present(support, DANA), present(sales, OMAR)])

  expect(statuses(results)).toEqual([200, 409])
  expect(results.find((r) => r.status === 409)!.body.code).toBe('RESERVED')
  expect(await countPresented(PETER)).toBe(1)
})

test('presentations of the same candidate wait for each other', async () => {
  const support = await applicationId(PETER, SUPPORT_AGENT)
  const sales = await applicationId(PETER, SALES_REP)
  let both!: Promise<{ status: number }[]>

  await whileUncommitted(
    (db) => lockCandidate(db, PETER),
    async () => {
      both = Promise.all([present(support), present(sales)])
      await waitUntilBlocked(2)
      expect(await countPresented(PETER)).toBe(0)
    },
  )

  expect(statuses(await both)).toEqual([200, 409])
})

// No constraint covers drafts, so this is the test that protects the lock when adding.
test('adding waits for a presentation in progress and then sees the reservation', async () => {
  const support = await applicationId(PETER, SUPPORT_AGENT)
  let adding!: ReturnType<typeof add>

  await whileUncommitted(
    async (db) => {
      await lockCandidate(db, PETER)
      await db.query("UPDATE applications SET status = 'presented' WHERE id = $1", [support])
    },
    async () => {
      adding = add(PETER, SUPPORT_ENGINEER)
      await waitUntilBlocked(1)
    },
  )

  expect(await adding).toMatchObject({ status: 409, body: { code: 'RESERVED' } })
  expect(await applicationsTo(PETER, SUPPORT_ENGINEER)).toEqual([])
})

test('presenting waits for a summary being emptied', async () => {
  await saveSummary(NALEDI, 'Keeps web apps running.')
  const { body } = await add(NALEDI, SUPPORT_ENGINEER)
  let presenting!: ReturnType<typeof present>

  await whileUncommitted(
    (db) => db.query("UPDATE candidates SET summary = '' WHERE id = $1", [NALEDI]),
    async () => {
      presenting = present(body.id)
      await waitUntilBlocked(1)
    },
  )

  expect(await presenting).toMatchObject({ status: 409, body: { code: 'SUMMARY_MISSING' } })
})

test('adding twice at once leaves a single draft', async () => {
  const results = await Promise.all([
    add(LUCIA, SUPPORT_AGENT, DANA),
    add(LUCIA, SUPPORT_AGENT, OMAR),
  ])

  expect(statuses(results)).toEqual([201, 409])
  expect(await applicationsTo(LUCIA, SUPPORT_AGENT)).toHaveLength(1)
})

test('withdrawing twice at once succeeds once', async () => {
  const id = await applicationId(PETER, SUPPORT_AGENT)
  expect(statuses(await Promise.all([withdraw(id), withdraw(id)]))).toEqual([200, 409])
})

test('changes to different candidates do not wait for each other', async () => {
  await whileUncommitted(
    (db) => lockCandidate(db, PETER),
    async () => {
      expect((await add(LUCIA, SUPPORT_AGENT)).status).toBe(201)
    },
  )
})

// The database is a second barrier, in case something writes without taking the lock.
test('the database refuses presentations to two clients', async () => {
  await expect(
    getPool().query("UPDATE applications SET status = 'presented' WHERE candidate_id = $1", [PETER]),
  ).rejects.toMatchObject({ constraint: 'one_client_at_a_time' })
})

test('the database refuses two active applications to one opening', async () => {
  await expect(
    getPool().query(
      `INSERT INTO applications (candidate_id, opening_id, client_id)
       SELECT $1, id, client_id FROM openings WHERE id = $2`,
      [PETER, SALES_REP],
    ),
  ).rejects.toMatchObject({ constraint: 'one_active_per_opening' })
})

test('a change made without the lock still ends in a clear answer', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const support = await applicationId(PETER, SUPPORT_AGENT)
  const sales = await applicationId(PETER, SALES_REP)
  let presenting!: ReturnType<typeof present>

  await whileUncommitted(
    (db) => db.query("UPDATE applications SET status = 'presented' WHERE id = $1", [support]),
    async () => {
      presenting = present(sales)
      await waitUntilBlocked(1)
    },
  )

  expect(await presenting).toMatchObject({ status: 409, body: { code: 'RESERVED' } })
  expect(log).toHaveBeenCalledOnce()
  log.mockRestore()
})
