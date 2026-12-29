'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export function SearchBox({ initial }: { initial: string }) {
  const router = useRouter()
  const [text, setText] = useState(initial)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Follows the address when it changes from outside, like the "Clear search" link.
  useEffect(() => setText(initial), [initial])

  function search(value: string) {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      router.replace(value.trim() ? `/?q=${encodeURIComponent(value.trim())}` : '/')
    }, 200)
  }

  return (
    <input
      type="search"
      className="field mt-6"
      placeholder="Search by name or role"
      aria-label="Search candidates by name or role"
      value={text}
      onChange={(event) => search(event.target.value)}
    />
  )
}
