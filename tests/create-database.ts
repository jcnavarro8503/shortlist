import pg from 'pg'

export default async function createTestDatabase() {
  const url = process.env.DATABASE_URL ?? 'postgres://staffing:staffing@localhost:5433/staffing'
  const name = `${new URL(url).pathname.slice(1)}_test`

  const db = new pg.Client(url)
  await db.connect()
  const { rowCount } = await db.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])
  if (rowCount === 0) await db.query(`CREATE DATABASE "${name}"`)
  await db.end()
}
