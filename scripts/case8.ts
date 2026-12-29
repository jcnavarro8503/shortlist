// Case 8: Dana and Omar present Peter Vale to different clients at the same moment.
// Runs against the local app, or against the address given as the first argument.
import type { Profile } from '../src/lib/queries.ts'

const baseUrl = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

async function call(path: string, body?: object) {
  const response = await fetch(baseUrl + path, body && { method: 'POST', body: JSON.stringify(body) })
  return { status: response.status, body: await response.json() }
}

async function peterApplications() {
  const { body } = await call('/api/candidates/k6')
  return (body as Profile).applications
}

console.log(`Restoring the sample data in ${baseUrl}`)
const reset = await call('/api/reset', {})
if (reset.status !== 200) throw new Error(`The reset failed: ${reset.body.message}`)

const drafts = await peterApplications()
const draftFor = (title: string) => drafts.find((a) => a.opening.title === title)!.id

const support = draftFor('Customer Support Agent')
const sales = draftFor('Sales Representative')

console.log('Presenting Peter Vale twice at the same time...\n')
const [dana, omar] = await Promise.all([
  call(`/api/applications/${support}/present`, { recruiterId: 'r1' }),
  call(`/api/applications/${sales}/present`, { recruiterId: 'r2' }),
])

console.log('Dana -> Customer Support Agent:', dana.status, dana.body.message ?? 'presented')
console.log('Omar -> Sales Representative:  ', omar.status, omar.body.message ?? 'presented')

const saved = await peterApplications()
console.log('\nSaved:')
for (const a of saved) console.log(`  ${a.opening.title} (${a.opening.clientName}): ${a.status}`)

const rejected = [dana, omar].filter((r) => r.status === 409 && r.body.code === 'RESERVED')
const accepted = [dana, omar].filter((r) => r.status === 200)
const presented = saved.filter((a) => a.status === 'presented')
const passed = accepted.length === 1 && rejected.length === 1 && presented.length === 1

console.log(passed ? '\nPASSED: exactly one succeeded.' : '\nFAILED')
process.exitCode = passed ? 0 : 1
