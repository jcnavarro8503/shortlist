import type { Block } from './rules.ts'

export type Action = 'add' | 'present' | 'withdraw'

// What the recruiter reads: why it's blocked, and the applications to look at to fix it.
export type Reason = {
  code: Block['code']
  message: string
  related: { id: string; title: string }[]
}

export function explain(action: Action, block: Block, candidateName: string): Reason {
  return { code: block.code, message: messageFor(action, block, candidateName), related: relatedTo(block) }
}

function messageFor(action: Action, block: Block, name: string) {
  switch (block.code) {
    case 'OPENING_CLOSED':
      return action === 'add'
        ? 'This opening is closed. Choose an open one.'
        : "This opening has closed, so this draft can't be presented. You can withdraw it."
    case 'ALREADY_ACTIVE':
      return block.application.status === 'draft'
        ? `${name} already has a draft here. Go to it to present or withdraw it.`
        : `${name} is already presented here. To start again, first withdraw that application.`
    case 'RESERVED': {
      const goal = action === 'add' ? 'add this candidate to another client' : 'present this draft'
      const titles = block.applications.map((a) => a.opening.title).join(', ')
      return `${name} is reserved for ${block.clientName}. To ${goal}, first withdraw: ${titles}.`
    }
    case 'SUMMARY_MISSING':
      return `${name} needs a summary before being presented.`
    case 'NOT_A_DRAFT':
      return block.status === 'presented'
        ? 'This application is already presented.'
        : 'This application was withdrawn.'
    case 'ALREADY_WITHDRAWN':
      return 'This application was already withdrawn.'
  }
}

function relatedTo(block: Block) {
  const applications =
    block.code === 'RESERVED'
      ? block.applications
      : block.code === 'ALREADY_ACTIVE'
        ? [block.application]
        : []
  return applications.map((a) => ({ id: a.id, title: a.opening.title }))
}
