'use client'

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="card py-12 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <button type="button" className="button-primary mt-4" onClick={() => retry()}>
        Try again
      </button>
    </div>
  )
}
