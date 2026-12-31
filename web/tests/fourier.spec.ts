import { expect, test } from '@playwright/test'
import { compare, fft24, spectrum } from '../src/fourier'
import { sampleRecord } from '../src/sampling'

const samples = sampleRecord(1, 24).readings.map(r => r.sum)

test('each complex FFT bin agrees with the direct sum', () => {
  const impulse = Array.from({ length: 24 }, (_, n) => Number(n === 5))
  for (const readings of [samples, impulse]) {
    const bins = fft24(readings)
    expect(bins).toHaveLength(24)
    for (let k = 0; k < 24; k++) {
      let re = 0
      let im = 0
      readings.forEach((x, n) => {
        const angle = 2 * Math.PI * n * k / 24
        re += x * Math.cos(angle)
        im -= x * Math.sin(angle)
      })
      expect(bins[k].re).toBeCloseTo(re, 10)
      expect(bins[k].im).toBeCloseTo(im, 10)
    }
  }
})

test('one-sided amplitudes preserve the two inputs and single endpoints', () => {
  const { bins, coefficients } = spectrum(samples)
  expect(bins).toHaveLength(13)
  bins.forEach((bin, k) => {
    const match = compare(samples, k)
    expect(bin.frequency).toBe(k / 24)
    expect(bin.amplitude).toBeCloseTo(k === 3 ? 1 : k === 6 ? 0.5 : 0, 10)
    expect(match.total).toBeCloseTo(k === 3 ? 12 : k === 6 ? 6 : 0, 10)
    expect(match.total).toBeCloseTo(match.endpoint ? coefficients[k].re : -coefficients[k].im, 10)
  })
  expect(compare(Array(24).fill(1), 0).total).toBe(24)
  expect(spectrum(Array(24).fill(1)).bins[0].amplitude).toBeCloseTo(1, 10)
  const alternating = Array.from({ length: 24 }, (_, n) => (-1) ** n)
  expect(spectrum(alternating).bins[12].amplitude).toBeCloseTo(1, 10)
})

for (const width of [320, 1280]) {
  test.describe('frequency sweep at ' + width, () => {
    test.use({ viewport: { width, height: 800 }, reducedMotion: 'reduce', hasTouch: true })

    test('tests fixed readings and progressively reveals matches', async ({ page }) => {
      await page.goto('./#wave-superposition')
      await page.locator('#delay').press('End')
      await page.locator('#interval-3').check()
      await page.locator('nav a[href="#fourier-analysis"]').click()
      const lesson = page.locator('section[aria-labelledby="fourier-analysis"]')
      const slider = lesson.getByRole('slider')
      const peaks = lesson.getByRole('region', { name: 'Peaks found' })
      const signal = lesson.getByRole('img').first()
      const plot = lesson.getByRole('img').last()
      const dots = () => signal.locator('circle').evaluateAll(nodes => nodes.map(n => n.getAttribute('cy')))
      const initial = await dots()
      expect(initial).toHaveLength(25) // legend and 24 readings
      await page.keyboard.press('Tab')
      await expect(slider).toBeFocused()
      await expect(slider).toHaveCSS('outline-style', 'solid')
      await expect(slider).toHaveValue('2')
      await expect(lesson.getByText(/We draw the orange line ourselves/)).toBeVisible()
      const example = lesson.locator('p').filter({ hasText: 'At 6 seconds' })
      await expect(example).toContainText('there’s no bar here')
      await slider.press('ArrowRight')
      await expect(example).toContainText('The line is at -1.00. Multiply them to get 1.00 m, so the bar points up')
      await lesson.getByRole('button', { name: 'Start over' }).click()
      await expect(peaks).toContainText('No peaks yet')
      await expect(plot.getByText('4 s')).toHaveCount(0)
      const chart = (await plot.boundingBox())!
      const control = (await slider.boundingBox())!
      expect(chart.y - control.y - control.height).toBeLessThan(12)
      const status = lesson.getByRole('status')
      await expect(status).toContainText('1 of 13 shown')
      await plot.tap({ position: { x: 42 + (chart.width - 68) / 2, y: 110 } })
      await expect(slider).toHaveValue('6')
      await expect(slider).toBeFocused()
      await expect(status).toContainText('2 of 13 shown')
      await expect(peaks.locator('p')).toHaveText(['0.250 hertz · 4 seconds · 0.50 meters'])
      await plot.click({ position: { x: 42 + (chart.width - 68) / 6, y: 170 } })
      await expect(slider).toHaveValue('2')
      await expect(status).toContainText('2 of 13 shown')
      await lesson.getByRole('button', { name: 'Start over' }).click()
      await slider.press('Home')
      for (let k = 0; k <= 12; k++) {
        if (k) await slider.press('ArrowRight')
        const amplitude = k === 3 ? 1 : k === 6 ? 0.5 : 0
        const hz = (k / 24).toFixed(3)
        await expect(slider).toHaveAttribute('aria-valuetext',
          hz + ' hertz, ' + k + (k === 1 ? ' cycle' : ' cycles') + ' in 24 seconds, amplitude ' + amplitude.toFixed(2) + ' meters')
        await expect(lesson.getByRole('status')).toContainText(
          'Sum ' + (12 * amplitude).toFixed(2) + ' m · Amplitude ' + amplitude.toFixed(2) + ' m')
        expect(await dots()).toEqual(initial)
        const ring = plot.locator('circle').last()
        expect(Number(await ring.getAttribute('cy'))).toBeCloseTo(170 - 112 * amplitude)
        expect(Number(await ring.getAttribute('cx'))).toBeCloseTo(42 + ((await plot.boundingBox())!.width - 68) * k / 12)
        const thumbX = control.x + 11 + (control.width - 22) * k / 12
        expect(Math.abs(chart.x + Number(await ring.getAttribute('cx')) - thumbX)).toBeLessThan(1)
        await expect(plot.locator('circle[fill="#75e5cb"]')).toHaveCount(k === 0 ? 2 : k === 1 ? 3 : k + 1)
        if (k === 3) await expect(peaks.locator('p')).toHaveText(['0.125 hertz · 8 seconds · 1.00 meters'])
        if (k === 6) await lesson.screenshot({ path: test.info().outputPath('spectrum.png') })
      }
      await slider.press('Home')
      await expect(peaks.locator('p')).toHaveText([
        '0.125 hertz · 8 seconds · 1.00 meters', '0.250 hertz · 4 seconds · 0.50 meters',
      ])
      await lesson.getByRole('button', { name: 'Start over' }).tap()
      await expect(peaks).toContainText('No peaks yet')
      await expect(slider).toHaveValue('2')
      await lesson.getByRole('button', { name: 'Show full spectrum' }).click()
      await expect(peaks.locator('p')).toHaveCount(2)
      await expect(status).toContainText('13 of 13 shown')
      await expect(lesson.getByRole('button', { name: 'Show full spectrum' })).toBeDisabled()
      await expect(slider).toHaveValue('2')
      await expect(page.locator('#delay')).toHaveValue('4')
      await expect(page.locator('#interval-3')).toBeChecked()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  })
}

test('the worked coefficient follows the frequency with math open', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('./#fourier-analysis')
  const lesson = page.locator('section[aria-labelledby="fourier-analysis"]')
  const summary = lesson.locator('summary')
  const math = lesson.locator('.calculation')
  const slider = lesson.getByRole('slider')
  await expect(math).toBeHidden()
  await summary.click()
  for (const [k, result] of ['0', '−12i', '0', '0', '−6i'].entries()) {
    if (k) await slider.press('ArrowRight')
    await expect(math).toContainText('X[' + (k + 2) + '] = C − iS = ' + result)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  await summary.click()
  await summary.click()
  await expect(slider).toHaveValue('6')
  await expect(math).toContainText('2 × 6.00 / 24 = 0.50 m')
  await slider.press('End')
  await expect(math).toContainText('no separate negative-frequency partner')
})
