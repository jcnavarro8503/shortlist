import Link from 'next/link'
import { connection } from 'next/server'
import { Avatar } from '../components/avatar.tsx'
import { SearchBox } from '../components/search-box.tsx'
import { listCandidates } from '../lib/queries.ts'

type Props = { searchParams: Promise<{ q?: string | string[] }> }

export default async function CandidatesPage({ searchParams }: Props) {
  await connection()
  const { q } = await searchParams
  const search = typeof q === 'string' ? q : ''
  const candidates = await listCandidates(search)

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Candidates</h1>
      <p className="mt-1 text-muted">Pick someone to see where they fit.</p>

      <SearchBox initial={search} />

      {candidates.length === 0 ? (
        <p className="card mt-6 text-center">
          No candidates match “{search}”.{' '}
          <Link href="/" className="link">
            Clear search
          </Link>
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {candidates.map((candidate) => (
            <li key={candidate.id}>
              <Link
                href={`/candidates/${candidate.id}`}
                className="card flex h-full items-center gap-4 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
              >
                <Avatar name={candidate.name} />
                <span>
                  <span className="block font-semibold">{candidate.name}</span>
                  <span className="block text-sm text-muted">{candidate.role}</span>
                  {candidate.reservedFor && (
                    <span className="mt-1 inline-block rounded-full bg-presented-soft px-2.5 py-0.5 text-xs font-semibold text-presented">
                      Reserved for {candidate.reservedFor}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
