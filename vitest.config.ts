import { defineConfig } from 'vitest/config'

// Tests use their own database, next to the app's, so they never touch its data.
const appUrl =
  process.env.DATABASE_URL ?? 'postgres://staffing:staffing@localhost:5433/staffing'
const testUrl = new URL(appUrl)
testUrl.pathname += '_test'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: 'tests/create-database.ts',
    env: { DATABASE_URL: testUrl.href },
    // The files share one database.
    fileParallelism: false,
  },
})
