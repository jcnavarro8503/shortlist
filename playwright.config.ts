import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // Every test restores the sample data, so they have to take turns.
  workers: 1,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    // For example PW_CHANNEL=chrome, to use the installed one instead of downloading it.
    channel: process.env.PW_CHANNEL,
  },
})
