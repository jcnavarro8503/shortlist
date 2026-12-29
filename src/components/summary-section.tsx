'use client'

import { useEffect, useRef, useState } from 'react'
import { callApi } from '../lib/api-client.ts'
import { MAX_SUMMARY } from '../lib/constants.ts'
import type { Candidate } from '../lib/rules.ts'
import { SUMMARY_FIELD } from './element-ids.ts'

type Props = {
  candidate: Candidate
  editing: boolean
  onEdit: () => void
  onClose: (saved: boolean) => void
}

export function SummarySection({ candidate, editing, onEdit, onClose }: Props) {
  const editButton = useRef<HTMLButtonElement>(null)

  function close(saved: boolean) {
    onClose(saved)
    // The profile may move the focus somewhere better right after this.
    setTimeout(() => {
      if (document.activeElement === document.body) editButton.current?.focus()
    })
  }

  return (
    <section aria-labelledby="summary-title" className="card mt-6">
      <div className="flex min-h-10 items-center justify-between gap-4">
        <h2 id="summary-title" className="text-xl font-bold">
          Summary
        </h2>
        {!editing && (
          <button
            ref={editButton}
            type="button"
            className="button-quiet"
            aria-label="Edit summary"
            onClick={onEdit}
          >
            Edit
          </button>
        )}
      </div>
      {editing ? (
        <SummaryEditor candidate={candidate} onClose={close} />
      ) : (
        <p className={`mt-1 whitespace-pre-line wrap-anywhere ${candidate.summary ? '' : 'text-muted'}`}>
          {candidate.summary || 'No summary yet. It’s needed before presenting to a client.'}
        </p>
      )}
    </section>
  )
}

type EditorProps = { candidate: Candidate; onClose: (saved: boolean) => void }

function SummaryEditor({ candidate, onClose }: EditorProps) {
  const [text, setText] = useState(candidate.summary)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    field.current?.focus()
    field.current?.setSelectionRange(MAX_SUMMARY, MAX_SUMMARY)
    field.current?.scrollIntoView({ block: 'center' })
  }, [])

  async function save() {
    if (saving) return
    setSaving(true)
    setError('')
    const result = await callApi('PATCH', `/api/candidates/${candidate.id}`, { summary: text })
    setSaving(false)
    if (result.ok) onClose(true)
    else setError(result.message)
  }

  return (
    <form
      className="mt-2"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <textarea
        ref={field}
        id={SUMMARY_FIELD}
        className="field"
        rows={3}
        maxLength={MAX_SUMMARY}
        aria-labelledby="summary-title"
        placeholder="What should the client know about this person?"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {error && (
        <p role="alert" className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <button type="submit" className="button-primary" aria-disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          className="button-quiet"
          aria-disabled={saving}
          onClick={() => !saving && onClose(false)}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
