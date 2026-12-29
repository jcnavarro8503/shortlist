import { afterAll, beforeAll, beforeEach } from 'vitest'
import { POST as addRoute } from '../src/app/api/applications/route.ts'
import { POST as presentRoute } from '../src/app/api/applications/[id]/present/route.ts'
import { POST as withdrawRoute } from '../src/app/api/applications/[id]/withdraw/route.ts'
import { GET as profileRoute, PATCH as summaryRoute } from '../src/app/api/candidates/[id]/route.ts'
import { getPool } from '../src/lib/db.ts'
import type { Profile } from '../src/lib/queries.ts'
import { resetSampleData, setUpDatabase } from '../src/lib/sample-data.ts'

export const LUCIA = 'k1'
export const TOMAS = 'k2'
export const NALEDI = 'k3'
export const IVAN = 'k4'
export const CARLA = 'k5'
export const PETER = 'k6'

export const SUPPORT_AGENT = 'o1' // Example Dental
export const OFFICE_ASSISTANT = 'o2' // Example Dental
export const SALES_REP = 'o3' // Example Roofing
export const SUPPORT_ENGINEER = 'o4' // Example Software
export const BOOKKEEPER = 'o5' // Example Roofing, closed

export const DANA = 'r1'
export const OMAR = 'r2'

export function useSampleData() {
  beforeAll(setUpDatabase)
  beforeEach(resetSampleData)
  afterAll(() => getPool().end())
}

function request(method: string, body?: unknown) {
  return new Request('http://test', { method, body: body === undefined ? null : JSON.stringify(body) })
}

const withId = (id: string) => ({ params: Promise.resolve({ id }) })

async function read(response: Response) {
  return { status: response.status, body: await response.json() }
}

export async function add(candidateId: string, openingId: string, recruiterId = DANA) {
  return read(await addRoute(request('POST', { candidateId, openingId, recruiterId })))
}

export async function present(applicationId: string, recruiterId = DANA) {
  return read(await presentRoute(request('POST', { recruiterId }), withId(applicationId)))
}

export async function withdraw(applicationId: string, recruiterId = DANA) {
  return read(await withdrawRoute(request('POST', { recruiterId }), withId(applicationId)))
}

export async function saveSummary(candidateId: string, summary: unknown) {
  return read(await summaryRoute(request('PATCH', { summary }), withId(candidateId)))
}

export async function profileOf(candidateId: string): Promise<Profile> {
  return (await read(await profileRoute(request('GET'), withId(candidateId)))).body
}

export async function openingFor(candidateId: string, openingId: string) {
  return (await profileOf(candidateId)).openings.find((o) => o.id === openingId)!
}

export async function applicationsTo(candidateId: string, openingId: string) {
  return (await profileOf(candidateId)).applications.filter((a) => a.opening.id === openingId)
}

export async function applicationId(candidateId: string, openingId: string) {
  return (await applicationsTo(candidateId, openingId))[0]!.id
}
