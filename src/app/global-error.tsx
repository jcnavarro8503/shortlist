'use client'

import ErrorPage from './error.tsx'
import './globals.css'

// Used when the layout itself fails, for example if the database is down.
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body className="p-8">
        <title>Shortlist</title>
        <ErrorPage retry={retry} />
      </body>
    </html>
  )
}
