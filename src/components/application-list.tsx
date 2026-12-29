'use client'

import { useEffect, useRef, useState } from 'react'
import type { Profile } from '../lib/queries.ts'
import type { Status } from '../lib/rules.ts'
import { applicationElement, presentButton } from './element-ids.ts'
import { Reason } from './reason.tsx'
import type { Rejection } from './rejection.tsx'

type Application = Profile['applications'][number]

type Actions = {
  onPresent: (id: string, title: string) => void
  onWithdraw: (id: string, title: string) => void
  onAddSummary: (id: string) => void
  onGoToApplication: (id: string) => void
}

type Props = Actions & {
  applications: Application[]
  pendingRow: string | null
  busy: boolean
  rejection: Rejection | null
}

export function ApplicationList({ applications, pendingRow, busy, rejection, ...actions }: Props) {
  const active = applications.filter((a) => a.status !== 'withdrawn')
  const withdrawn = applications.filter((a) => a.status === 'withdrawn')

  return (
    <>
      {active.length === 0 && (
        <p className="mt-3 rounded-2xl border border-dashed border-field p-4 text-muted">
          No active applications. Add one from the openings.
        </p>
      )}
      <ul className="mt-3 grid gap-3">
        {active.map((application) => (
          <ActiveApplication
            key={application.id}
            application={application}
            pending={pendingRow === application.id}
            busy={busy}
            rejection={rejection?.rowId === application.id ? rejection.message : undefined}
            {...actions}
          />
        ))}
      </ul>

      {withdrawn.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-muted">Withdrawn ({withdrawn.length})</h3>
          <ul className="mt-2 grid gap-2">
            {withdrawn.map(({ id, status, opening }) => (
              <li
                key={id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-line px-4 py-3 text-sm text-muted"
              >
                <span>
                  {opening.title} · {opening.clientName}
                </span>
                <StatusBadge status={status} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

type RowProps = Actions & {
  application: Application
  pending: boolean
  busy: boolean
  rejection: string | undefined
}

function ActiveApplication({ application, pending, busy, rejection, ...actions }: RowProps) {
  const { id, status, opening, addedBy, blocked } = application
  const [clicked, setClicked] = useState<'present' | 'withdraw'>()
  const [confirming, setConfirming] = useState(false)
  const withdrawButton = useRef<HTMLButtonElement>(null)

  function withdraw() {
    if (busy) return
    setClicked('withdraw')
    actions.onWithdraw(id, opening.title)
  }

  return (
    <li
      id={applicationElement(id)}
      tabIndex={-1}
      className="card outline-none focus:animate-arrive focus:border-brand"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold">{opening.title}</h3>
          <p className="text-sm text-muted">
            {opening.clientName}
            {addedBy && ` · Added by ${addedBy}`}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      <Reason reason={blocked} rejection={rejection} onGoToApplication={actions.onGoToApplication} />

      {confirming ? (
        <ConfirmWithdraw
          clientName={opening.clientName}
          busy={busy}
          pending={pending}
          onConfirm={withdraw}
          onCancel={() => {
            if (busy) return
            setConfirming(false)
            // The button is back on the page after this render.
            setTimeout(() => withdrawButton.current?.focus())
          }}
        />
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {status === 'draft' && !blocked && (
            <button
              id={presentButton(id)}
              type="button"
              className="button-primary"
              aria-label={`Present to ${opening.clientName} for ${opening.title}`}
              aria-disabled={busy}
              onClick={() => {
                setClicked('present')
                actions.onPresent(id, opening.title)
              }}
            >
              {pending && clicked === 'present' ? 'Presenting…' : 'Present'}
            </button>
          )}
          {blocked?.code === 'SUMMARY_MISSING' && (
            <button
              type="button"
              className="button-primary"
              aria-label={`Add summary to present for ${opening.title}`}
              onClick={() => actions.onAddSummary(id)}
            >
              Add summary
            </button>
          )}
          <button
            ref={withdrawButton}
            type="button"
            className="button-quiet"
            aria-label={`Withdraw from ${opening.title}`}
            aria-disabled={busy}
            onClick={() => (status === 'presented' ? setConfirming(true) : withdraw())}
          >
            {pending && clicked === 'withdraw' ? 'Withdrawing…' : 'Withdraw'}
          </button>
        </div>
      )}
    </li>
  )
}

type ConfirmProps = {
  clientName: string
  busy: boolean
  pending: boolean
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmWithdraw({ clientName, busy, pending, onConfirm, onCancel }: ConfirmProps) {
  const confirmButton = useRef<HTMLButtonElement>(null)
  useEffect(() => confirmButton.current?.focus(), [])

  return (
    <div
      role="group"
      aria-label="Confirm withdrawal"
      className="mt-3"
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
    >
      <p className="text-sm">{clientName} can already see this candidate. Withdraw anyway?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          ref={confirmButton}
          type="button"
          className="button-danger"
          aria-disabled={busy}
          onClick={onConfirm}
        >
          {pending ? 'Withdrawing…' : 'Yes, withdraw'}
        </button>
        <button type="button" className="button-quiet" aria-disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}

const badges: Record<Status, string> = {
  draft: 'bg-draft-soft text-draft',
  presented: 'bg-presented-soft text-presented',
  withdrawn: 'bg-withdrawn-soft text-withdrawn',
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badges[status]}`}>
      {status}
    </span>
  )
}
