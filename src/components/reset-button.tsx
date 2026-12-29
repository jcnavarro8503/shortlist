'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { callApi } from '../lib/api-client.ts'

export function ResetButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function reset() {
    if (busy) return
    if (!confirm('Restore the sample data? This undoes every change, for everyone using the app.')) return

    setBusy(true)
    const result = await callApi('POST', '/api/reset')
    setBusy(false)
    if (!result.ok) alert(result.message)
    router.refresh()
  }

  return (
    <button type="button" className="button-quiet" onClick={reset}>
      {busy ? (
        'Restoring…'
      ) : (
        <span>
          Reset <span className="max-sm:hidden">sample</span> data
        </span>
      )}
    </button>
  )
}
