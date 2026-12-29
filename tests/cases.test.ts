// The cases from the brief, through the same API the screen uses.
// Case 8 is in simultaneous.test.ts.
import { describe, expect, test } from 'vitest'
import { getPool } from '../src/lib/db.ts'
import {
  add,
  applicationId,
  applicationsTo,
  BOOKKEEPER,
  CARLA,
  IVAN,
  LUCIA,
  NALEDI,
  OFFICE_ASSISTANT,
  openingFor,
  PETER,
  present,
  profileOf,
  SALES_REP,
  saveSummary,
  SUPPORT_AGENT,
  SUPPORT_ENGINEER,
  TOMAS,
  useSampleData,
  withdraw,
} from './helpers.ts'

useSampleData()

describe('cases from the brief', () => {
  test('1. adding Lucia creates a draft', async () => {
    expect((await add(LUCIA, SUPPORT_AGENT)).status).toBe(201)

    const [application] = await applicationsTo(LUCIA, SUPPORT_AGENT)
    expect(application).toMatchObject({ status: 'draft', addedBy: 'Dana' })
  })

  test('2. Tomas is reserved for Example Dental, but can join its other opening', async () => {
    const message =
      'Tomas Quill is reserved for Example Dental. ' +
      'To add this candidate to another client, first withdraw: Customer Support Agent.'

    expect((await openingFor(TOMAS, SALES_REP)).blocked?.message).toBe(message)
    expect(await add(TOMAS, SALES_REP)).toMatchObject({
      status: 409,
      body: { code: 'RESERVED', message },
    })
    expect(await applicationsTo(TOMAS, SALES_REP)).toEqual([])

    expect((await add(TOMAS, OFFICE_ASSISTANT)).status).toBe(201)
  })

  test('3. withdrawing Tomas frees him straight away', async () => {
    expect((await withdraw(await applicationId(TOMAS, SUPPORT_AGENT))).status).toBe(200)

    expect((await openingFor(TOMAS, SALES_REP)).blocked).toBeNull()
    expect((await add(TOMAS, SALES_REP)).status).toBe(201)
  })

  test('4. Naledi can be added, but needs a summary before being presented', async () => {
    const { body } = await add(NALEDI, SUPPORT_ENGINEER)

    expect(await present(body.id)).toMatchObject({ status: 409, body: { code: 'SUMMARY_MISSING' } })

    await saveSummary(NALEDI, 'Keeps web apps running.')
    expect((await present(body.id)).status).toBe(200)
  })

  test('5. Ivan already has a draft for Sales Representative', async () => {
    const { blocked } = await openingFor(IVAN, SALES_REP)

    expect(blocked?.message).toBe('Ivan Marsh already has a draft here. Go to it to present or withdraw it.')
    expect(blocked?.related).toEqual([
      { id: await applicationId(IVAN, SALES_REP), title: 'Sales Representative' },
    ])
    expect(await add(IVAN, SALES_REP)).toMatchObject({ status: 409, body: { code: 'ALREADY_ACTIVE' } })
  })

  test('6. Carla can be added again after a withdrawal', async () => {
    expect((await add(CARLA, SUPPORT_ENGINEER)).status).toBe(201)

    const statuses = (await applicationsTo(CARLA, SUPPORT_ENGINEER)).map((a) => a.status)
    expect(statuses.sort()).toEqual(['draft', 'withdrawn'])
  })

  test.each([LUCIA, TOMAS, NALEDI, IVAN, CARLA, PETER])(
    '7. nobody can be added to Bookkeeper (%s)',
    async (candidate) => {
      expect((await openingFor(candidate, BOOKKEEPER)).blocked?.code).toBe('OPENING_CLOSED')
      expect(await add(candidate, BOOKKEEPER)).toMatchObject({
        status: 409,
        body: { code: 'OPENING_CLOSED', message: 'This opening is closed. Choose an open one.' },
      })
    },
  )
})

describe('beyond the cases', () => {
  test('a candidate stays reserved until every presentation to that client is withdrawn', async () => {
    const { body: office } = await add(TOMAS, OFFICE_ASSISTANT)
    await present(office.id)

    await withdraw(await applicationId(TOMAS, SUPPORT_AGENT))
    expect(await add(TOMAS, SALES_REP)).toMatchObject({ status: 409, body: { code: 'RESERVED' } })

    await withdraw(office.id)
    expect((await add(TOMAS, SALES_REP)).status).toBe(201)
  })

  test("a draft explains why it can't be presented before anyone tries", async () => {
    await present(await applicationId(PETER, SUPPORT_AGENT))

    const [salesDraft] = await applicationsTo(PETER, SALES_REP)
    expect(salesDraft).toMatchObject({
      status: 'draft',
      blocked: {
        code: 'RESERVED',
        message:
          'Peter Vale is reserved for Example Dental. ' +
          'To present this draft, first withdraw: Customer Support Agent.',
      },
    })
  })

  test('nobody can be presented once the opening has closed', async () => {
    const draft = await applicationId(PETER, SUPPORT_AGENT)
    await getPool().query("UPDATE openings SET status = 'closed' WHERE id = $1", [SUPPORT_AGENT])

    expect(await present(draft)).toMatchObject({ status: 409, body: { code: 'OPENING_CLOSED' } })
    expect((await withdraw(draft)).status).toBe(200)
  })

  test('drafts reserve nobody', async () => {
    expect((await add(PETER, SUPPORT_ENGINEER)).status).toBe(201)
  })

  test('a summary of only spaces does not count', async () => {
    const { body } = await add(NALEDI, SUPPORT_ENGINEER)
    await saveSummary(NALEDI, '   ')
    expect(await present(body.id)).toMatchObject({ status: 409, body: { code: 'SUMMARY_MISSING' } })
  })

  test('repeating an action explains what already happened', async () => {
    const presented = await applicationId(TOMAS, SUPPORT_AGENT)
    expect((await present(presented)).body.message).toBe('This application is already presented.')

    await withdraw(presented)
    expect((await withdraw(presented)).body.message).toBe('This application was already withdrawn.')
    expect((await present(presented)).body.message).toBe('This application was withdrawn.')
  })
})

describe('bad requests', () => {
  test('an unknown recruiter is rejected and nothing is saved', async () => {
    expect((await add(LUCIA, SUPPORT_AGENT, 'nobody')).status).toBe(400)
    expect((await profileOf(LUCIA)).applications).toEqual([])
  })

  test('the summary must be text of a reasonable length', async () => {
    expect((await saveSummary(LUCIA, 42)).status).toBe(400)
    expect((await saveSummary(LUCIA, 'a'.repeat(2001))).status).toBe(400)
  })

  test('malformed ids and text are rejected', async () => {
    expect((await present('nothing')).status).toBe(400)
    expect((await saveSummary(LUCIA, 'Hidden \0 character')).status).toBe(400)
  })

  test('unknown records give a 404', async () => {
    expect((await add('nobody', SUPPORT_AGENT)).status).toBe(404)
    expect((await add(LUCIA, 'nothing')).status).toBe(404)
    expect((await withdraw(crypto.randomUUID())).status).toBe(404)
  })
})
