import type { Reason as ReasonData } from '../lib/messages.ts'
import { RejectionMessage } from './candidate-profile.tsx'

type Props = {
  reason: ReasonData | null
  // What the server just answered. It takes the place of the usual reason.
  rejection?: string | undefined
  onGoToApplication: (id: string) => void
}

// Why something is blocked, with a way to reach the applications that block it.
export function Reason({ reason, rejection, onGoToApplication }: Props) {
  return (
    <>
      {rejection ? (
        <RejectionMessage message={rejection} />
      ) : (
        reason && <p className="mt-2 text-sm text-muted">{reason.message}</p>
      )}
      {reason?.related.map(({ id, title }) => (
        <button
          key={id}
          type="button"
          className="link mt-1 mr-4"
          aria-label={`Go to application: ${title}`}
          onClick={() => onGoToApplication(id)}
        >
          Go to application{reason.related.length > 1 && `: ${title}`}
        </button>
      ))}
    </>
  )
}
