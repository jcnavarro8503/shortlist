// The business rules, with no database or framework involved. The profile uses
// them to explain every option up front, and the transactions in applications.ts
// use the same functions to accept or reject the action.

export type Status = 'draft' | 'presented' | 'withdrawn'

export type Candidate = { id: string; name: string; role: string; summary: string }

export type Opening = {
  id: string
  title: string
  status: 'open' | 'closed'
  clientId: string
  clientName: string
}

export type Application = {
  id: string
  status: Status
  opening: Opening
  addedBy: string | null
}

export type Block =
  | { code: 'OPENING_CLOSED' }
  | { code: 'ALREADY_ACTIVE'; application: Application }
  | { code: 'RESERVED'; clientName: string; applications: Application[] }
  | { code: 'SUMMARY_MISSING' }
  | { code: 'NOT_A_DRAFT'; status: Status }
  | { code: 'ALREADY_WITHDRAWN' }

// Presented applications that reserve the candidate for a client other than this one.
function reservedElsewhere(clientId: string, applications: Application[]): Block | null {
  const presented = applications.filter(
    (a) => a.status === 'presented' && a.opening.clientId !== clientId,
  )
  const first = presented[0]
  if (!first) return null
  return { code: 'RESERVED', clientName: first.opening.clientName, applications: presented }
}

export function checkAdd(opening: Opening, applications: Application[]): Block | null {
  if (opening.status === 'closed') return { code: 'OPENING_CLOSED' }

  const active = applications.find(
    (a) => a.opening.id === opening.id && a.status !== 'withdrawn',
  )
  if (active) return { code: 'ALREADY_ACTIVE', application: active }

  return reservedElsewhere(opening.clientId, applications)
}

export function checkPresent(
  application: Application,
  candidate: Candidate,
  applications: Application[],
): Block | null {
  if (application.status !== 'draft') return { code: 'NOT_A_DRAFT', status: application.status }
  if (application.opening.status === 'closed') return { code: 'OPENING_CLOSED' }

  const reserved = reservedElsewhere(application.opening.clientId, applications)
  if (reserved) return reserved

  if (!candidate.summary.trim()) return { code: 'SUMMARY_MISSING' }
  return null
}

export function checkWithdraw(application: Application): Block | null {
  return application.status === 'withdrawn' ? { code: 'ALREADY_WITHDRAWN' } : null
}
