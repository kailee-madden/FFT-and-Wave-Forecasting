import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/guide/'

export default defineConfig({
  testDir: 'tests',
  use: { baseURL, channel: process.env.BROWSER_CHANNEL },
  webServer: {
    command: 'npm run build && npm run preview -- --base /guide/ --host 127.0.0.1 --strictPort',
    url: baseURL,
  },
})
