import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type pg from 'pg'
import { transaction } from './db.ts'

const readDbFile = (name: string) => readFile(join(process.cwd(), 'db', name), 'utf8')

// Creates the tables if needed and loads the sample data only into an empty database.
export async function setUpDatabase() {
  const schema = await readDbFile('schema.sql')
  await transaction(async (db) => {
    // Two containers may start together during a deploy.
    await db.query('SELECT pg_advisory_xact_lock(1)')
    await db.query(schema)
    const { rowCount } = await db.query('SELECT 1 FROM candidates LIMIT 1')
    if (rowCount === 0) await loadSampleData(db)
  })
}

export async function resetSampleData() {
  await transaction(async (db) => {
    // Waits for any action in progress and holds new ones until the data is back.
    await db.query('LOCK TABLE candidates IN EXCLUSIVE MODE')
    await db.query(`
      DELETE FROM applications;
      DELETE FROM candidates;
      DELETE FROM openings;
      DELETE FROM clients;
      DELETE FROM recruiters;
    `)
    await loadSampleData(db)
  })
}

async function loadSampleData(db: pg.PoolClient) {
  const data = JSON.parse(await readDbFile('sample-data.json'))

  await db.query(
    `INSERT INTO recruiters (id, name)
     SELECT id, name FROM json_to_recordset($1) AS r (id text, name text)`,
    [JSON.stringify(data.recruiters)],
  )
  await db.query(
    `INSERT INTO clients (id, name)
     SELECT id, name FROM json_to_recordset($1) AS c (id text, name text)`,
    [JSON.stringify(data.clients)],
  )
  await db.query(
    `INSERT INTO openings (id, client_id, title, status)
     SELECT id, "clientId", title, status
       FROM json_to_recordset($1) AS o (id text, "clientId" text, title text, status text)`,
    [JSON.stringify(data.openings)],
  )
  await db.query(
    `INSERT INTO candidates (id, name, role, summary)
     SELECT id, name, role, summary
       FROM json_to_recordset($1) AS k (id text, name text, role text, summary text)`,
    [JSON.stringify(data.candidates)],
  )
  await db.query(
    `INSERT INTO applications (candidate_id, opening_id, client_id, status)
     SELECT a."candidateId", o.id, o.client_id, a.status
       FROM json_to_recordset($1) AS a ("candidateId" text, "openingId" text, status text)
       JOIN openings o ON o.id = a."openingId"`,
    [JSON.stringify(data.applications)],
  )
}
