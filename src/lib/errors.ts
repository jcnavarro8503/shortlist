import type { Reason } from './messages.ts'

export class RuleError extends Error {
  reason: Reason

  constructor(reason: Reason) {
    super(reason.message)
    this.reason = reason
  }
}

export class NotFoundError extends Error {}

export class BadRequestError extends Error {}
