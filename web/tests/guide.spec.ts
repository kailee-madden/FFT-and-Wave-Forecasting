import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from '@playwright/test'

const intro = (page: Page) => page.locator('section[aria-labelledby="buoy-trace"]')

test('direct preview loads using only local assets', async ({ page, baseURL }) => {
  const failures: string[] = []
  page.on('request', request => {
    if (!request.url().startsWith(baseURL!)) failures.push(request.url())
  })
  page.on('requestfailed', request => failures.push(request.url()))
  page.on('response', response => {
    if (!response.ok() && response.status() !== 304) failures.push(response.url())
  })
  await page.goto('./')
  for (const id of ['wave-superposition', 'buoy-measurements', 'fourier-analysis', 'buoy-trace']) {
    await page.goto('./#' + id)
    await page.reload()
    await expect(page.locator('#' + id)).toBeFocused()
    await expect(page.locator('header img')).toHaveJSProperty('complete', true)
    expect(await page.locator('header img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(page.locator('body')).toHaveCSS('margin', '0px')
  }
  await expect(intro(page).locator('h2')).toBeInViewport()
  await expect(intro(page).getByRole('slider')).toBeVisible()
  await expect(intro(page).locator('summary')).toBeVisible()
  expect(failures).toEqual([])
})

test('contents follow published headings in order', async ({ page }) => {
  await page.goto('./')
  const headings = page.locator('article h2')
  const links = page.getByRole('navigation').getByRole('link')
  await expect(links).toHaveText(await headings.allTextContents())
  for (const [i, heading] of (await headings.all()).entries()) {
    await expect(links.nth(i)).toHaveAttribute('href', '#' + await heading.getAttribute('id'))
  }
  await page.keyboard.press('Tab')
  await expect(links.first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#buoy-trace$/)
  await expect(headings.first()).toBeFocused()
  await page.reload()
  await expect(headings.first()).toBeFocused()
  await expect(headings.first()).toBeInViewport()
})

test('unknown fragment leaves the introduction available', async ({ page }) => {
  await page.goto('./#missing')
  await expect(page.locator('h1')).toBeInViewport()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link').first()).toBeFocused()
})

for (const width of [320, 1280]) {
  test(`readable layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({width, height: 800})
    await page.goto('./')
    await expect(intro(page).locator('h2')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
    expect(results.violations).toEqual([])
  })
}

test('the prediction and explanation stand alone', async ({ page }) => {
  await page.goto('./#buoy-trace')
  await expect(intro(page).locator('details')).not.toHaveAttribute('open')
  await expect(page.getByText(/Does that make this a 1-meter wave/)).toBeVisible()
  await expect(page.getByText(/Zero marks the mean/)).toBeVisible()
  await expect(intro(page).getByText('Illustration')).toBeVisible()
})

test.describe('explore the trace', () => {
  test.use({ hasTouch: true })
  test('pointer, touch and keys select synchronized samples', async ({ page }) => {
    await page.goto('./')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(intro(page).locator('h2')).toBeFocused()
    await page.keyboard.press('Tab')
    const slider = intro(page).getByRole('slider', {name: 'Select time (s)'})
    await expect(slider).toBeFocused()
    const box = (await slider.boundingBox())!
    async function sample(time: number, elevation: string) {
      await expect(slider).toHaveValue(String(time))
      await expect(slider).toHaveAccessibleDescription(`Time ${time} s · Elevation ${elevation} m`)
      await expect(slider).toHaveAttribute('aria-valuetext', `${time} seconds, elevation ${elevation} meters`)
      await expect(page.locator('#reading')).toHaveText(`Time ${time} s · Elevation ${elevation} m`)
      const tick = intro(page).locator('.plot g').filter({hasText: /^0$/}).first()
      const start = Number(await tick.locator('line').getAttribute('x1'))
      const end = Number(await intro(page).locator('.plot g').filter({hasText: /^8$/}).locator('line').getAttribute('x1'))
      const dot = intro(page).locator('.plot circle')
      expect(Number(await dot.getAttribute('cx'))).toBeCloseTo(start + (end-start)*time/8)
      const top = Number(await tick.locator('line').getAttribute('y1'))
      const bottom = Number(await tick.locator('line').getAttribute('y2'))
      expect(((bottom+top)-2*Number(await dot.getAttribute('cy')))/(bottom-top)).toBeCloseTo(Number(elevation))
    }
    await sample(2, '1.00')
    await slider.press('ArrowRight')
    await sample(2.5, '0.92')
    await slider.press('Home')
    await sample(0, '0.00')
    await page.mouse.click(box.x + box.width * .75, box.y + 22)
    await sample(6, '-1.00')
    await expect(intro(page).locator('output')).toContainText('2.00 m below the crest')
    await page.touchscreen.tap(box.x + box.width / 2, box.y + 22)
    await sample(4, '0.00')
    await slider.press('End')
    await sample(8, '0.00')
  })
})

test('math explains the model without resetting the selection', async ({ page }) => {
  await page.goto('./#buoy-trace')
  const slider = intro(page).getByRole('slider')
  await slider.press('ArrowLeft')
  const summary = intro(page).locator('summary')
  for (const open of [true, false]) {
    await summary.press('Enter')
    await expect(page.getByText(/Amplitude,/)).toBeVisible({visible: open})
    await expect(slider).toHaveValue('1.5')
    await expect(page.locator('#reading')).toHaveText('Time 1.5 s · Elevation 0.92 m')
  }
})

test('reduced motion keeps every sample available manually', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await page.goto('./#buoy-trace')
  const slider = intro(page).getByRole('slider')
  await expect(slider).toHaveValue('2')
  const marker = intro(page).locator('.plot circle')
  const start = await marker.getAttribute('cx')
  await page.clock.fastForward(5000)
  await expect(marker).toHaveAttribute('cx', start!)
  await slider.press('Home')
  for (let t = 0; t <= 8; t += .5) {
    if (t) await slider.press('ArrowRight')
    await expect(page.locator('#reading')).toContainText(`Time ${t} s ·`)
  }
})

test('the worked calculation tracks the marker from crest to trough', async ({ page }) => {
  await page.goto('./#buoy-trace')
  await expect(page.getByText('this wave is 2 meters high.')).toBeVisible()
  await intro(page).locator('summary').click()
  const calculation = intro(page).locator('.equation').last()
  await expect(calculation).toHaveText('1 m × sin(0.5π) = 1.00 m')
  const slider = intro(page).getByRole('slider')
  for (let i = 0; i < 8; i++) await slider.press('ArrowRight')
  await expect(calculation).toHaveText('1 m × sin(1.5π) = −1.00 m')
  await expect(page.getByText('Elevation at 6 s')).toBeVisible()
})

test('the opening connects buoy motion to frequency', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('header')).toContainText('fast Fourier transform (FFT)')
  await expect(intro(page).locator('details')).not.toHaveAttribute('open')
  await expect(intro(page).getByText(/One full cycle takes 8 seconds/)).toBeVisible()
  await expect(intro(page).getByText(/hertz \(Hz\).*One hertz means one complete cycle per second/)).toBeVisible()
  await expect(intro(page).getByText(/one eighth.*0\.125 Hz.*regardless of its height/)).toBeVisible()
  await expect(intro(page).getByText(/4-second wave.*twice the frequency, 0\.25 Hz/)).toBeVisible()
  await intro(page).locator('summary').click()
  const math = intro(page).locator('details')
  await expect(math.getByText(/0\.125 Hz/)).toBeVisible()
  await expect(math.getByText(/1 \/ 0\.0625 Hz = 16 s/)).toBeVisible()
})

test('each published fragment leads into its own experiment', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('nav a').nth(3)).toHaveAttribute('href', '#fourier-analysis')
  for (const [id, input] of [['buoy-trace', 'time'], ['wave-superposition', 'delay'], ['buoy-measurements', 'interval-1'], ['fourier-analysis', 'frequency']]) {
    await page.locator('nav a[href="#' + id + '"]').press('Enter')
    await expect(page.locator('#' + id)).toBeFocused()
    await page.reload()
    await expect(page.locator('#' + id)).toBeFocused()
    await expect(page.locator('#' + id)).toBeInViewport()
    await page.keyboard.press('Tab')
    await expect(page.locator('#' + input)).toBeFocused()
  }
})

test('lesson three starts undelayed and maintains its own settings', async ({ page }) => {
  await page.goto('./#wave-superposition')
  await page.locator('#delay').press('End')
  const link = page.getByRole('link').nth(2)
  await expect(link).toHaveAttribute('href', '#buoy-measurements')
  await link.click()
  await expect(page.locator('#buoy-measurements')).toBeFocused()
  await expect(page.getByText(/fixed delay of 0 seconds/)).toBeVisible()
  const choice = (value: number) => page.getByRole('radio', { name: value + ' s', exact: true })
  await expect(choice(1)).toBeChecked()
  await expect(choice(24)).toBeChecked()
  await choice(3).check()
  await choice(48).check()
  await expect(page.locator('#delay')).toHaveValue('4')
  await page.locator('#delay').press('Home')
  await expect(choice(3)).toBeChecked()
  await expect(choice(48)).toBeChecked()
})
