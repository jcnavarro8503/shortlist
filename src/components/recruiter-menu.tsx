'use client'

import { useRouter } from 'next/navigation'
import { RECRUITER_COOKIE } from '../lib/constants.ts'
import type { Recruiter } from '../lib/queries.ts'

export function RecruiterMenu({ recruiters, current }: { recruiters: Recruiter[]; current: string }) {
  const router = useRouter()

  function choose(id: string) {
    document.cookie = `${RECRUITER_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`
    router.refresh()
  }

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted max-sm:sr-only">Recruiter</span>
      <select
        className="min-h-10 rounded-full border border-field/60 bg-white px-3 transition hover:border-brand font-semibold"
        value={current}
        onChange={(event) => choose(event.target.value)}
      >
        {recruiters.map((recruiter) => (
          <option key={recruiter.id} value={recruiter.id}>
            {recruiter.name}
          </option>
        ))}
      </select>
    </label>
  )
}
