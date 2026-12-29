'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="card text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <button type="button" className="button-primary mt-4" onClick={reset}>
        Try again
      </button>
    </div>
  )
}
