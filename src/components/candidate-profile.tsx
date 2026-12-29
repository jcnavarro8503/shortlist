'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { callApi, type Result } from '../lib/api-client.ts'
import type { Profile } from '../lib/queries.ts'
import { ApplicationList } from './application-list.tsx'
import { Avatar } from './avatar.tsx'
import { OpeningList } from './opening-list.tsx'
import { SummarySection } from './summary-section.tsx'

export type Rejection = { rowId: string; message: string }

// Ids of the elements that can receive the focus after an action.
export const applicationElement = (id: string) => `application-${id}`
export const presentButton = (id: string) => `present-${id}`
export const REJECTION = 'rejection'
const APPLICATIONS_TITLE = 'applications-title'

export function CandidateProfile({ profile, recruiterId }: { profile: Profile; recruiterId: string }) {
  const { candidate, applications, openings } = profile
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [pendingRow, setPendingRow] = useState<string | null>(null)
  const [rejection, setRejection] = useState<Rejection | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [editingSummary, setEditingSummary] = useState(false)
  const draftToPresent = useRef<string | null>(null)
  const nextFocus = useRef<string | null>(null)

  // Buttons disappear once they've done their job. When the fresh profile arrives,
  // the focus moves to whatever the recruiter needs next.
  useEffect(() => {
    if (refreshing || !nextFocus.current) return
    const element = document.getElementById(nextFocus.current)
    nextFocus.current = null
    element?.focus()
  }, [refreshing, profile, rejection])

  async function run(rowId: string, request: () => Promise<Result>, onSuccess: (id?: string) => void) {
    if (pendingRow || refreshing) return
    setPendingRow(rowId)
    setRejection(null)
    setAnnouncement('')

    const result = await request()
    if (result.ok) {
      onSuccess(result.id)
    } else {
      setRejection({ rowId, message: result.message })
      nextFocus.current = REJECTION
    }
    setPendingRow(null)
    startRefresh(() => router.refresh())
  }

  const add = (openingId: string, title: string) =>
    run(
      openingId,
      () => callApi('POST', '/api/applications', { candidateId: candidate.id, openingId, recruiterId }),
      (id) => {
        nextFocus.current = applicationElement(id!)
        setAnnouncement(`${candidate.name} added to ${title} as a draft.`)
      },
    )

  const present = (id: string, title: string) =>
    run(
      id,
      () => callApi('POST', `/api/applications/${id}/present`, { recruiterId }),
      () => {
        nextFocus.current = applicationElement(id)
        setAnnouncement(`${candidate.name} presented for ${title}.`)
      },
    )

  const withdraw = (id: string, title: string) =>
    run(
      id,
      () => callApi('POST', `/api/applications/${id}/withdraw`, { recruiterId }),
      () => {
        nextFocus.current = APPLICATIONS_TITLE
        setAnnouncement(`Application for ${title} withdrawn.`)
      },
    )

  function goToApplication(id: string) {
    document.getElementById(applicationElement(id))?.focus()
  }

  function addSummaryFor(applicationId: string) {
    draftToPresent.current = applicationId
    setEditingSummary(true)
  }

  function summaryClosed(saved: boolean) {
    setEditingSummary(false)
    const draft = draftToPresent.current
    draftToPresent.current = null
    if (draft) nextFocus.current = saved ? presentButton(draft) : applicationElement(draft)
    if (saved) setAnnouncement('Summary saved.')
    startRefresh(() => router.refresh())
  }

  const presented = applications.filter((a) => a.status === 'presented')
  const rowStillVisible =
    applications.some((a) => a.id === rejection?.rowId && a.status !== 'withdrawn') ||
    openings.some((o) => o.id === rejection?.rowId)

  return (
    <>
      <div className="mt-4 flex items-center gap-4">
        <Avatar name={candidate.name} large />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{candidate.name}</h1>
          <p className="text-muted">{candidate.role}</p>
        </div>
      </div>

      {presented[0] && (
        <p className="mt-4 rounded-xl bg-presented-soft px-4 py-3 text-sm text-presented">
          <strong>Reserved for {presented[0].opening.clientName}</strong> (
          {presented.map((a) => a.opening.title).join(', ')})
        </p>
      )}

      <SummarySection
        candidate={candidate}
        editing={editingSummary}
        onEdit={() => setEditingSummary(true)}
        onClose={summaryClosed}
      />

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        <section aria-labelledby={APPLICATIONS_TITLE}>
          <h2 id={APPLICATIONS_TITLE} tabIndex={-1} className="w-fit rounded text-xl font-bold">
            Applications
          </h2>
          {rejection && !rowStillVisible && <RejectionMessage message={rejection.message} />}
          <ApplicationList
            applications={applications}
            pendingRow={pendingRow}
            rejection={rejection}
            onPresent={present}
            onWithdraw={withdraw}
            onAddSummary={addSummaryFor}
            onGoToApplication={goToApplication}
          />
        </section>

        <OpeningList
          openings={openings}
          pendingRow={pendingRow}
          rejection={rejection}
          onAdd={add}
          onGoToApplication={goToApplication}
        />
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </>
  )
}

export function RejectionMessage({ message }: { message: string }) {
  return (
    <p
      id={REJECTION}
      role="alert"
      tabIndex={-1}
      className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger"
    >
      {message}
    </p>
  )
}
