// Combinations the sample data can't reach, mostly around closed openings.
import { expect, test } from 'vitest'
import {
  type Application,
  checkAdd,
  checkPresent,
  checkWithdraw,
  type Opening,
  type Status,
} from '../src/lib/rules.ts'

const ana = { id: 'k', name: 'Ana', role: 'Tester', summary: 'Finds bugs.' }

function opening(id: string, clientId: string, status: Opening['status'] = 'open'): Opening {
  return { id, title: id, status, clientId, clientName: clientId }
}

function application(id: string, status: Status, to: Opening): Application {
  return { id, status, opening: to, addedBy: null }
}

const reception = opening('Reception', 'Dental')
const roofer = opening('Roofer', 'Roofing')

test("a draft can't be presented once its opening closes", () => {
  const draft = application('a', 'draft', opening('Reception', 'Dental', 'closed'))
  expect(checkPresent(draft, ana, [draft])).toEqual({ code: 'OPENING_CLOSED' })
})

test('an application can be withdrawn from a closed opening', () => {
  const presented = application('a', 'presented', opening('Reception', 'Dental', 'closed'))
  expect(checkWithdraw(presented)).toBeNull()
})

test('a presentation in a closed opening still reserves the candidate', () => {
  const presented = application('a', 'presented', opening('Reception', 'Dental', 'closed'))
  expect(checkAdd(roofer, [presented])).toMatchObject({ code: 'RESERVED', clientName: 'Dental' })
})

test('the reservation names every application to withdraw', () => {
  const both = [
    application('a', 'presented', reception),
    application('b', 'presented', opening('Billing', 'Dental')),
  ]
  expect(checkAdd(roofer, both)).toEqual({
    code: 'RESERVED',
    clientName: 'Dental',
    applications: both,
  })
})

test('a closed opening is explained first, because freeing the candidate would not help', () => {
  const presented = application('a', 'presented', reception)
  expect(checkAdd(opening('Roofer', 'Roofing', 'closed'), [presented])).toEqual({
    code: 'OPENING_CLOSED',
  })
})
