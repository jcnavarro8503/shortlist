import { cookies } from 'next/headers'
import { RECRUITER_COOKIE } from './constants.ts'
import { listRecruiters } from './queries.ts'

// There's always someone selected, so choosing a recruiter never costs a click.
export async function getCurrentRecruiter() {
  const recruiters = await listRecruiters()
  const chosen = (await cookies()).get(RECRUITER_COOKIE)?.value
  return { recruiters, current: recruiters.find((r) => r.id === chosen) ?? recruiters[0]! }
}
