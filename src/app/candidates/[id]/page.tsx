import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { cache } from 'react'
import { CandidateProfile } from '../../../components/candidate-profile.tsx'
import { Icon } from '../../../components/icons.tsx'
import { getCurrentRecruiter } from '../../../lib/current-recruiter.ts'
import { getProfile } from '../../../lib/queries.ts'

type Props = { params: Promise<{ id: string }> }

// The title and the page need the same profile.
const loadProfile = cache(getProfile)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection()
  const profile = await loadProfile((await params).id)
  return { title: profile?.candidate.name ?? 'Not found' }
}

export default async function CandidatePage({ params }: Props) {
  await connection()
  const profile = await loadProfile((await params).id)
  if (!profile) notFound()
  const { current } = await getCurrentRecruiter()

  return (
    <>
      <Link href="/" className="link">
        <Icon name="back" />
        Candidates
      </Link>
      <CandidateProfile profile={profile} recruiterId={current.id} />
    </>
  )
}
