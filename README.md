# Shortlist

A small app for a staffing agency. A recruiter opens a candidate's profile and adds them to a job opening with one click. Every opening says up front whether the candidate can be added and, if not, why and what to do about it.

**Live app:** https://staging-shortlist-app.ami1ny.easypanel.host

Built with Next.js, TypeScript and PostgreSQL.

## Run it

You only need [Docker](https://docs.docker.com/get-started/get-docker/), running.

```
git clone https://github.com/jcnavarro8503/shortlist.git
cd shortlist
docker compose up --build
```

Open http://localhost:3000. The sample data is loaded the first time, and your changes are still there after a restart. If port 3000 or 5433 is taken, create a `.env` file with `APP_PORT=8080` or `DB_PORT=5434`.

With the app running, use another terminal for the rest:

| To | Run |
| --- | --- |
| Reset the sample data | `docker compose exec app npm run reset` |
| Run the tests | `docker compose run --rm --build test` |
| Run case 8 | `docker compose exec app npm run case8` |

- The tests use their own database, so they don't touch the app's data.
- Case 8 resets the sample data, sends both requests at the same time, and prints the two answers and what was saved. To run it against another address, add it at the end: `npm run case8 https://example.com`. That resets the data there too.
- The **Reset sample data** button in the app does the same as the command. Anyone using the app can press it, which is fine for invented data and lets you start each case from scratch.

### Browser tests

These follow the cases from the brief on the real screen and count the clicks. They need Node 26 and the app running, and they reset its data.

```
npm install
npx playwright install chromium
npm run test:e2e
```

To use your installed Chrome instead of downloading a browser, skip the second line and set `PW_CHANNEL=chrome`. If you changed `APP_PORT`, set `BASE_URL=http://localhost:8080` too.

### Working on the code

```
docker compose up -d db
npm install
npm run setup
npm run dev
```

Stop the `app` container first, or use another port with `npm run dev -- -p 3100`. If you changed `DB_PORT`, also set `DATABASE_URL=postgres://staffing:staffing@localhost:5434/staffing` in this terminal.

## Where things are

| Path | What it does |
| --- | --- |
| `src/lib/rules.ts` | The rules, as plain functions |
| `src/lib/messages.ts` | The sentence shown for each blocked option |
| `src/lib/applications.ts` | Add, present and withdraw, each in a transaction |
| `src/lib/queries.ts` | What the list and the profile read |
| `src/app/api` | The API routes |
| `src/components` | The profile screen |
| `db` | Tables and sample data |
| `tests`, `e2e` | Tests for the rules and for the screen |

## Main decisions

**Next.js and PostgreSQL.** The screen and the API are one project with one language, so the types and the rules are written once. PostgreSQL has the two things this problem needs: row locks and constraints that can compare clients.

**The same rules explain and enforce.** The profile runs `checkAdd` for every opening and `checkPresent` for every draft to show the reasons. The server runs the same functions again before saving. If a colleague acts first, the server refuses and the screen shows the new reason.

**One change at a time per candidate.** Every rule is about a single candidate, so adding, presenting or withdrawing first locks that candidate's row (`SELECT … FOR UPDATE`) and only then reads their applications. In case 8 the second request waits, sees that Peter is already presented, and gets the reason. Recruiters working on different candidates never wait for each other.

**The database is a second barrier.** A partial unique index allows one active application per candidate and opening. An exclusion constraint refuses presentations to two clients. If code that skips the lock is ever added, these still hold.

**The reservation isn't stored.** It's worked out from the presented applications, so withdrawing the last one frees the candidate immediately.

**Plain SQL, no ORM.** The lock and the constraints are the heart of the solution, and I wanted them to be easy to read.

### Where the brief was open

- If several things block an opening, the screen shows the one that matters most: closed, then already added, then reserved.
- A summary with only spaces counts as empty. It can be emptied after presenting, because the rule only asks for it before.
- An application can be withdrawn even if its opening has closed.
- Adding a candidate again creates a new application. The withdrawn one stays in the history.
- Withdrawing a presented candidate asks for confirmation, because the client can already see them. Drafts are withdrawn right away.
- Any recruiter can act on any application. The menu records who added it and who changed it last; the screen shows who added it.
- Summaries can have up to 2,000 characters. If two recruiters edit one at the same time, the last to save wins.

### With more time

- Real accounts, and a history of who changed what.
- Live updates, so a recruiter sees a colleague's change without returning to the tab. Today the page refreshes after each action and when the tab gets the focus.
- Asking for confirmation when a draft is withdrawn on an old screen, but a colleague has just presented it.
- Managing openings and clients. Closing an opening would need its own lock when adding or presenting.
- Paging the lists. They load everything, which is fine for this size.

## How I used AI

I used Claude Code for most of the work: reading the brief, writing the design, the code, the tests and this README. I set the process: no code until a design had been reviewed and corrected. I accepted its proposal of Next.js and PostgreSQL, but not the hosting services it suggested, and chose to run the app on my own VPS because there I control the deployment. The reviews were also done by AI, with separate reviewers for the database, Next.js, usability, testing and the brief itself.

Those reviews caught real mistakes. The first plan had a test for one recruiter adding a candidate while another presents them, but it could never fail: it only checked that two clients didn't both have presentations, and adding creates a draft. Without the lock, the bug would have gone unnoticed. The test now holds a presentation halfway, checks that the other request waits, and expects it to be refused. To be sure, the rules and the lock were removed one at a time to see the tests fail.

Running things found others. The database was given 30 seconds to start, and the first start on my computer took longer, so the documented command would have failed on a slow machine. A second round of reviews found that the search box dropped the space in "lucia ferro" while typing, and that an old error stayed on screen after fixing its cause. The first commits are large because the first version came together quickly. Those fixes came afterwards, grouped into a few commits.

## Another way

Recruiters don't really think "which opening is this person for?" one profile at a time. They have an opening to fill, and people in mind.

I'd try a command bar, available on every screen with one shortcut. The recruiter types "tomas office" and sees the action, "Add Tomas Quill to Office Assistant", or the reason it's blocked with the fix as the next action: "Withdraw from Customer Support Agent". Press Enter and it's done, with no page to visit and no clicks at all.

The same bar could work inside the email or chat where recruiters read profiles, so they wouldn't have to open the app. The rules and the API would stay as they are, because the bar only needs the same answers the profile already gets.
