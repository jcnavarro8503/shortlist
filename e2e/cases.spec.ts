import { expect, type Locator, type Page, test } from '@playwright/test'

test.beforeEach(async ({ request }) => {
  await request.post('/api/reset')
})

async function openProfile(page: Page, name: string) {
  await page.goto('/')
  await page.getByRole('link', { name }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

const applications = (page: Page) => page.getByRole('region', { name: 'Applications' })
const openings = (page: Page) => page.getByRole('region', { name: 'Openings' })

const rowOf = (section: Locator, title: string) =>
  section.getByRole('listitem').filter({ has: section.page().getByRole('heading', { name: title }) })

test('1. Lucia is added in two clicks from the list, one from her profile', async ({ page }) => {
  await page.addInitScript(() => {
    addEventListener('click', () => {
      sessionStorage.clicks = Number(sessionStorage.clicks ?? 0) + 1
    }, true)
  })

  await openProfile(page, 'Lucia Ferro')
  await page.getByRole('button', { name: 'Add to Customer Support Agent' }).click()

  const draft = rowOf(applications(page), 'Customer Support Agent')
  await expect(draft).toContainText('draft')
  await expect(draft).toContainText('Added by Dana')
  await expect(draft).toBeFocused()
  expect(await page.evaluate(() => sessionStorage.clicks)).toBe('2')
})

test('2. Tomas is reserved for Example Dental, and the screen says how to free him', async ({ page }) => {
  await openProfile(page, 'Tomas Quill')

  const sales = rowOf(openings(page), 'Sales Representative')
  await expect(sales).toContainText('Tomas Quill is reserved for Example Dental.')
  await expect(sales).toContainText('first withdraw: Customer Support Agent.')
  await expect(sales.getByRole('button', { name: /^Add/ })).toHaveCount(0)

  await sales.getByRole('button', { name: 'Go to Customer Support Agent application' }).click()
  await expect(rowOf(applications(page), 'Customer Support Agent')).toBeFocused()

  await page.getByRole('button', { name: 'Add to Office Assistant' }).click()
  await expect(rowOf(applications(page), 'Office Assistant')).toContainText('draft')
})

test('3. withdrawing Tomas lets him join Sales Representative straight away', async ({ page }) => {
  await openProfile(page, 'Tomas Quill')

  const withdraw = page.getByRole('button', { name: 'Withdraw from Customer Support Agent' })
  await withdraw.click()
  await page.keyboard.press('Escape')
  await expect(withdraw).toBeFocused()

  await withdraw.click()
  await page.getByRole('button', { name: 'Yes, withdraw' }).click()
  await expect(page.getByRole('heading', { name: 'Applications' })).toBeFocused()

  await page.getByRole('button', { name: 'Add to Sales Representative' }).click()
  await expect(rowOf(applications(page), 'Sales Representative')).toContainText('draft')
})

test('4. Naledi needs a summary, and the screen leads there and back', async ({ page }) => {
  await openProfile(page, 'Naledi Stone')
  await page.getByRole('button', { name: 'Add to Support Engineer' }).click()

  const draft = rowOf(applications(page), 'Support Engineer')
  await expect(draft).toContainText('Naledi Stone needs a summary before being presented.')
  await draft.getByRole('button', { name: 'Add summary' }).click()

  const summary = page.getByRole('textbox', { name: 'Summary' })
  await expect(summary).toBeFocused()
  await summary.fill('Keeps web apps running.')
  await page.getByRole('button', { name: 'Save' }).click()

  const present = draft.getByRole('button', { name: /^Present/ })
  await expect(present).toBeFocused()
  await present.click()
  await expect(draft).toContainText('presented')
  await expect(page.getByText('Reserved for Example Software', { exact: true })).toBeVisible()
})

test('5. Ivan already has a draft for Sales Representative', async ({ page }) => {
  await openProfile(page, 'Ivan Marsh')
  await expect(rowOf(openings(page), 'Sales Representative')).toContainText(
    'Ivan Marsh already has a draft here.',
  )
})

test('6. Carla can be added again after a withdrawal', async ({ page }) => {
  await openProfile(page, 'Carla Nube')
  await page.getByRole('button', { name: 'Add to Support Engineer' }).click()
  await expect(rowOf(applications(page), 'Support Engineer')).toContainText('draft')
  await expect(applications(page)).toContainText('Withdrawn (1)')
})

test('7. Bookkeeper is closed', async ({ page }) => {
  await openProfile(page, 'Lucia Ferro')
  await expect(rowOf(openings(page), 'Bookkeeper')).toContainText(
    'This opening is closed. Choose an open one.',
  )
})

test('8. the recruiter who arrives second sees why, next to the draft', async ({ page, request }) => {
  await openProfile(page, 'Peter Vale')
  const profile = await (await request.get('/api/candidates/k6')).json()
  const support = profile.applications.find((a: { opening: { id: string } }) => a.opening.id === 'o1')
  await request.post(`/api/applications/${support.id}/present`, { data: { recruiterId: 'r2' } })

  // This screen still shows the old state, with a Present button.
  const sales = rowOf(applications(page), 'Sales Representative')
  await sales.getByRole('button', { name: /^Present/ }).click()

  await expect(sales.getByRole('alert')).toContainText('Peter Vale is reserved for Example Dental.')
  await expect(sales.getByRole('alert')).toBeFocused()
  await expect(sales).toContainText('draft')
})

test('a withdrawal confirmed during another action waits for it', async ({ page }) => {
  await page.route('**/api/applications', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.continue()
  })
  await openProfile(page, 'Tomas Quill')
  await applications(page).getByRole('button', { name: /^Withdraw/ }).click()
  await page.getByRole('button', { name: 'Add to Office Assistant' }).click()

  const confirm = page.getByRole('button', { name: 'Yes, withdraw' })
  await expect(confirm).toHaveAttribute('aria-disabled', 'true')
  await confirm.click({ force: true })
  await expect(confirm).toHaveAttribute('aria-disabled', 'false')
  await confirm.click()
  await expect(applications(page).getByText('Withdrawn (1)')).toBeVisible()
})

test('the list can be searched, and Back shows fresh data', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('support engineer')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)

  await page.getByRole('searchbox').fill('tomas')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('Reserved for Example Dental')).toBeVisible()

  await page.getByRole('link', { name: 'Tomas Quill' }).click()
  await page.getByRole('button', { name: 'Withdraw from Customer Support Agent' }).click()
  await page.getByRole('button', { name: 'Yes, withdraw' }).click()
  await expect(applications(page)).toContainText('Withdrawn (1)')
  await page.goBack()
  await expect(page.getByRole('link', { name: 'Tomas Quill' })).toBeVisible()
  await expect(page.getByText('Reserved for Example Dental')).toHaveCount(0)
})

test('the search keeps up with typing, and clearing it returns to the field', async ({ page }) => {
  await page.goto('/')
  const search = page.getByRole('searchbox')
  await search.pressSequentially('lucia ')
  await expect(page).toHaveURL('/?q=lucia')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  await search.pressSequentially('ferro')
  await expect(search).toHaveValue('lucia ferro')
  await expect(page).toHaveURL('/?q=lucia%20ferro')

  await search.fill('nobody')
  await expect(page.getByRole('status')).toHaveText('No candidates match “nobody”.')
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(search).toBeFocused()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(6)
})

test('a rejection goes away once the problem is fixed', async ({ page, request }) => {
  await openProfile(page, 'Ivan Marsh')
  await request.patch('/api/candidates/k4', { data: { summary: '' } })

  const draft = rowOf(applications(page), 'Sales Representative')
  await draft.getByRole('button', { name: /^Present/ }).click()
  await expect(draft.getByRole('alert')).toBeFocused()

  await draft.getByRole('button', { name: 'Add summary' }).click()
  await page.getByRole('textbox', { name: 'Summary' }).fill('Back in business.')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(draft.getByRole('button', { name: /^Present/ })).toBeFocused()
  await expect(draft.getByRole('alert')).toHaveCount(0)
})

test('an action on an application that no longer exists says so', async ({ page, request }) => {
  await openProfile(page, 'Ivan Marsh')
  await request.post('/api/reset')

  await page.getByRole('button', { name: 'Withdraw from Sales Representative' }).click()
  await expect(applications(page).getByRole('alert')).toHaveText('This application no longer exists.')
})

test('the chosen recruiter is remembered', async ({ page }) => {
  await openProfile(page, 'Lucia Ferro')
  await page.getByRole('combobox', { name: 'Recruiter' }).selectOption('Omar')
  await page.reload()
  await page.getByRole('button', { name: 'Add to Office Assistant' }).click()
  await expect(rowOf(applications(page), 'Office Assistant')).toContainText('Added by Omar')
})
