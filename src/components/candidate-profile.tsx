'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { callApi, type Result } from '../lib/api-client.ts'
import type { Profile } from '../lib/queries.ts'
import { ApplicationList } from './application-list.tsx'
import { Avatar } from './avatar.tsx'
import {
  APPLICATIONS_TITLE,
  applicationElement,
  presentButton,
  REJECTION,
  SUMMARY_FIELD,
} from './element-ids.ts'
import { Icon } from './icons.tsx'
import { OpeningList } from './opening-list.tsx'
import { type Rejection, RejectionMessage } from './rejection.tsx'
import { SummarySection } from './summary-section.tsx'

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
  const busy = pendingRow !== null || refreshing

  // Buttons disappear once they've done their job. When the fresh profile arrives,
  // the focus moves to whatever the recruiter needs next.
  useEffect(() => {
    if (refreshing || !nextFocus.current) return
    const element = document.getElementById(nextFocus.current)
    nextFocus.current = null
    element?.focus()
  }, [refreshing, profile, rejection])

  // The page refreshes when the window gets the focus, so an old answer may no longer be true.
  useEffect(() => {
    const clearRejection = () => setRejection(null)
    window.addEventListener('focus', clearRejection)
    return () => window.removeEventListener('focus', clearRejection)
  }, [])

  async function run(rowId: string, request: () => Promise<Result>, onSuccess: (id?: string) => void) {
    if (busy) return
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
    // In case the editor was already open.
    document.getElementById(SUMMARY_FIELD)?.focus()
  }

  function summaryClosed(saved: boolean) {
    setEditingSummary(false)
    const draft = draftToPresent.current
    draftToPresent.current = null
    if (draft) nextFocus.current = saved ? presentButton(draft) : applicationElement(draft)
    if (saved) {
      setRejection(null)
      setAnnouncement('Summary saved.')
    }
    startRefresh(() => router.refresh())
  }

  const presented = applications.filter((a) => a.status === 'presented')
  const rowStillVisible =
    applications.some((a) => a.id === rejection?.rowId && a.status !== 'withdrawn') ||
    openings.some((o) => o.id === rejection?.rowId)

  return (
    <>
      <div className="mt-6 flex items-center gap-5">
        <Avatar name={candidate.name} large />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{candidate.name}</h1>
          <p className="mt-1 text-lg text-muted">{candidate.role}</p>
        </div>
      </div>

      {presented[0] && (
        <p className="mt-6 flex items-start gap-2 rounded-2xl bg-presented-soft px-4 py-3 text-sm text-presented">
          <span className="mt-0.5">
            <Icon name="lock" />
          </span>
          <span>
            <strong>Reserved for {presented[0].opening.clientName}</strong> (
            {presented.map((a) => a.opening.title).join(', ')})
          </span>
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
            busy={busy}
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
          busy={busy}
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
