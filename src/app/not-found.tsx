import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="card text-center">
      <h1 className="text-xl font-bold">We couldn’t find that page</h1>
      <Link href="/" className="link mt-2">
        Back to candidates
      </Link>
    </div>
  )
}
