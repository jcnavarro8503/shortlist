'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Someone else may have changed the data while this tab was in the background,
// and the browser's Back button can bring an old copy of a page.
export function KeepFresh() {
  const router = useRouter()

  useEffect(() => {
    const refresh = () => router.refresh()
    const refreshAfterBack = () => setTimeout(refresh)
    window.addEventListener('focus', refresh)
    window.addEventListener('popstate', refreshAfterBack)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('popstate', refreshAfterBack)
    }
  }, [router])

  return null
}
