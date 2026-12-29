import pg from 'pg'

export type Db = pg.Pool | pg.PoolClient

let pool: pg.Pool | undefined

// Created on first use, so `next build` works without a database.
export function getPool() {
  if (!pool) {
    pool = new pg.Pool({
      connectionString:
        process.env.DATABASE_URL ?? 'postgres://staffing:staffing@localhost:5433/staffing',
    })
    // An idle connection can drop when the database restarts. The pool opens another one.
    pool.on('error', console.error)
  }
  return pool
}

export async function transaction<T>(work: (db: pg.PoolClient) => Promise<T>, mode = '') {
  const db = await getPool().connect()
  try {
    await db.query(`BEGIN ${mode}`)
    const result = await work(db)
    await db.query('COMMIT')
    return result
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    db.release()
  }
}
