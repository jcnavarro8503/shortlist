import { REJECTION } from './element-ids.ts'

// What the server answered when it refused an action, and the row it was about.
export type Rejection = { rowId: string; message: string }

export function RejectionMessage({ message }: { message: string }) {
  return (
    <p
      id={REJECTION}
      role="alert"
      tabIndex={-1}
      className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger"
    >
      {message}
    </p>
  )
}
