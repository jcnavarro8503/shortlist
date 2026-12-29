'use client'

import { useState } from 'react'
import type { Profile } from '../lib/queries.ts'
import { Icon } from './icons.tsx'
import { Reason } from './reason.tsx'
import type { Rejection } from './rejection.tsx'

type Opening = Profile['openings'][number]

type Props = {
  openings: Opening[]
  pendingRow: string | null
  busy: boolean
  rejection: Rejection | null
  onAdd: (openingId: string, title: string) => void
  onGoToApplication: (id: string) => void
}

export function OpeningList({ openings, pendingRow, busy, rejection, onAdd, onGoToApplication }: Props) {
  const [filter, setFilter] = useState('')
  const matches = openings.filter((o) =>
    `${o.title} ${o.clientName}`.toLowerCase().includes(filter.trim().toLowerCase()),
  )
  const available = matches.filter((o) => !o.blocked)
  const blocked = matches.filter((o) => o.blocked)

  const row = (opening: Opening) => (
    <li
      key={opening.id}
      className={`card ${opening.blocked ? 'bg-white/60 shadow-none' : 'transition hover:border-brand/50 hover:shadow-md'}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h4 className="font-bold">{opening.title}</h4>
          <p className="text-sm text-muted">{opening.clientName}</p>
        </div>
        {opening.blocked ? (
          <span className="text-muted">
            <Icon name="lock" />
          </span>
        ) : (
          <button
            type="button"
            className="button-primary"
            aria-label={`Add to ${opening.title}`}
            aria-disabled={busy}
            onClick={() => onAdd(opening.id, opening.title)}
          >
            <Icon name="plus" />
            {pendingRow === opening.id ? 'Adding…' : 'Add'}
          </button>
        )}
      </div>
      <Reason
        reason={opening.blocked}
        rejection={rejection?.rowId === opening.id ? rejection.message : undefined}
        onGoToApplication={onGoToApplication}
      />
    </li>
  )

  return (
    <section aria-labelledby="openings-title">
      <h2 id="openings-title" className="text-xl font-bold">
        Openings
      </h2>
      <input
        type="search"
        className="field mt-3"
        placeholder="Filter by title or client"
        aria-label="Filter openings by title or client"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      {matches.length === 0 && <p className="mt-4 text-muted">No openings match “{filter}”.</p>}

      {available.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold text-muted">Available ({available.length})</h3>
          <ul className="mt-2 grid gap-3">{available.map(row)}</ul>
        </>
      )}
      {blocked.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold text-muted">Not available ({blocked.length})</h3>
          <ul className="mt-2 grid gap-3">{blocked.map(row)}</ul>
        </>
      )}
    </section>
  )
}
