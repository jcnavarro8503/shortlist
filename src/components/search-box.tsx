'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

// `current` is the search in the address, and `found` how many candidates it matches.
export function SearchBox({ current, found }: { current: string; found: number }) {
  const router = useRouter()
  const [text, setText] = useState(current)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const lastSearch = useRef(current)

  // The address can also change from outside, with Back or the link in the header.
  // Our own searches are ignored here, or they would undo what's been typed since.
  useEffect(() => {
    if (current === lastSearch.current) return
    lastSearch.current = current
    setText(current)
  }, [current])

  useEffect(() => () => clearTimeout(timer.current), [])

  function searchFor(value: string) {
    lastSearch.current = value.trim()
    router.replace(value.trim() ? `/?q=${encodeURIComponent(value.trim())}` : '/')
  }

  function type(value: string) {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => searchFor(value), 200)
  }

  function clear() {
    clearTimeout(timer.current)
    setText('')
    searchFor('')
    input.current?.focus()
  }

  return (
    <>
      <input
        ref={input}
        type="search"
        className="field mt-6"
        placeholder="Search by name or role"
        aria-label="Search candidates by name or role"
        value={text}
        onChange={(event) => type(event.target.value)}
      />
      <p role="status" className={found === 0 ? 'mt-6 text-center' : 'sr-only'}>
        {found === 0 ? `No candidates match “${current}”.` : `Candidates found: ${found}`}
      </p>
      {found === 0 && (
        <p className="mt-2 text-center">
          <button type="button" className="link" onClick={clear}>
            Clear search
          </button>
        </p>
      )}
    </>
  )
}
