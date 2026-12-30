import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/FFT-and-Wave-Forecasting/'

export default defineConfig({
  testDir: 'tests',
  use: { baseURL, channel: process.env.BROWSER_CHANNEL },
  webServer: {
    command: 'npm run build && npm run preview -- --base /FFT-and-Wave-Forecasting/ --host 127.0.0.1 --strictPort',
    url: baseURL,
  },
})
