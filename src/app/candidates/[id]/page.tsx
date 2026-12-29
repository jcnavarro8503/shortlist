import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { CandidateProfile } from '../../../components/candidate-profile.tsx'
import { getCurrentRecruiter } from '../../../lib/current-recruiter.ts'
import { getProfile } from '../../../lib/queries.ts'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'Candidate' }

export default async function CandidatePage({ params }: Props) {
  await connection()
  const profile = await getProfile((await params).id)
  if (!profile) notFound()
  const { current } = await getCurrentRecruiter()

  return (
    <>
      <Link href="/" className="link">
        ← Candidates
      </Link>
      <CandidateProfile profile={profile} recruiterId={current.id} />
    </>
  )
}
