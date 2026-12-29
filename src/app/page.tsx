import { connection } from 'next/server'
import { listCandidates } from '../lib/queries.ts'

export default async function CandidatesPage() {
  await connection()
  const candidates = await listCandidates()
  return candidates.map((candidate) => <p key={candidate.id}>{candidate.name}</p>)
}
