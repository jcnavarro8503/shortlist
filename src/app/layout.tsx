import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { connection } from 'next/server'
import { KeepFresh } from '../components/keep-fresh.tsx'
import { RecruiterMenu } from '../components/recruiter-menu.tsx'
import { ResetButton } from '../components/reset-button.tsx'
import { getCurrentRecruiter } from '../lib/current-recruiter.ts'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Shortlist', template: '%s · Shortlist' },
  description: 'Add candidates to job openings, and always know why you can’t.',
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection()
  const { recruiters, current } = await getCurrentRecruiter()

  return (
    <html lang="en">
      <body>
        <header className="top-0 z-10 border-b border-line bg-white/80 backdrop-blur-lg sm:sticky">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 sm:gap-x-4 px-4 py-3">
            <Link href="/" className="mr-auto flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <span aria-hidden className="flex gap-1">
                <i className="size-2.5 rounded-full bg-brand" />
                <i className="size-2.5 rounded-full bg-coral" />
                <i className="size-2.5 rounded-full bg-presented" />
              </span>
              Shortlist
            </Link>
            <RecruiterMenu recruiters={recruiters} current={current.id} />
            <ResetButton />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        <KeepFresh />
      </body>
    </html>
  )
}
