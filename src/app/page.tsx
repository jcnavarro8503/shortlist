import Link from 'next/link'
import { connection } from 'next/server'
import { Avatar } from '../components/avatar.tsx'
import { Icon } from '../components/icons.tsx'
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
      <h1 className="text-4xl font-extrabold tracking-tight">Candidates</h1>
      <p className="mt-2 text-lg text-muted">Pick someone to see where they fit.</p>

      <SearchBox current={search} found={candidates.length} />

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {candidates.map((candidate) => (
          <li key={candidate.id}>
            <Link
              href={`/candidates/${candidate.id}`}
              className="card group relative flex h-full items-start gap-4 transition hover:-translate-y-1 hover:border-brand/50 hover:shadow-xl hover:shadow-brand/10"
            >
              <Avatar name={candidate.name} />
              <span>
                <span className="block font-bold">{candidate.name}</span>
                <span className="block text-sm text-muted">{candidate.role}</span>
                {candidate.reservedFor && (
                  <span className="badge mt-2 bg-presented-soft text-presented">
                    Reserved for {candidate.reservedFor}
                  </span>
                )}
              </span>
              <span className="absolute top-6 right-5 text-brand opacity-40 transition group-hover:translate-x-1 group-hover:opacity-100">
                <Icon name="arrow" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
