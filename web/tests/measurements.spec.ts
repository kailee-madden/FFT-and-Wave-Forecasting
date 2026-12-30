import { expect, test, type Page } from '@playwright/test'
import { durations, intervals, sampleRecord } from '../src/sampling'
import { formatElevation } from '../src/wave'

const lesson = (page: Page) => page.locator('section[aria-labelledby="buoy-measurements"]')
const radio = (page: Page, value: number) => page.getByRole('radio', { name: value + ' s', exact: true })

for (const width of [320, 1280]) {
  test(`dots, labels and table agree at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./#buoy-measurements')
    const section = lesson(page)
    await section.locator('summary').first().click()
    for (const duration of durations) {
      await radio(page, duration).check()
      for (const interval of intervals) {
        await radio(page, interval).check()
        const { readings } = sampleRecord(interval, duration)
        await expect(section.getByRole('status')).toHaveText(
          `Every ${interval} s for ${duration} s · ${readings.length} readings from 0 to ${duration - interval} s`)
        await expect(section.locator('.readings').getByRole('cell')).toHaveText(readings.map(r => formatElevation(r.sum) + ' m'))
        await expect(section.locator('.readings').getByRole('rowheader')).toHaveText(readings.map(r => r.time + ' s'))
        const dots = await section.locator('svg > g').evaluateAll(groups => groups.flatMap(group => {
          const labels = Array.from(group.querySelectorAll('text'))
          const [start, next] = labels
          const zero = labels.at(-2)!
          const unit = labels.at(-1)!
          return Array.from(group.querySelectorAll('circle'), dot => ({
            time: Number(start.textContent) + 3 * (dot.cx.baseVal.value - start.x.baseVal[0].value)
              / (next.x.baseVal[0].value - start.x.baseVal[0].value),
            sum: (zero.y.baseVal[0].value - 5 - dot.cy.baseVal.value) / (zero.y.baseVal[0].value - unit.y.baseVal[0].value),
          }))
        }))
        expect(dots).toHaveLength(readings.length)
        dots.forEach(({ time, sum }, i) => {
          expect(time).toBeCloseTo(readings[i].time)
          expect(sum).toBeCloseTo(readings[i].sum)
        })
        expect(await section.locator('svg').evaluate(svg => {
          const boxes = Array.from(svg.querySelectorAll('text'), t => t.getBoundingClientRect())
          const frame = svg.getBoundingClientRect()
          return boxes.every((a, i) => a.left >= frame.left && a.right <= frame.right &&
            boxes.slice(i + 1).every(b => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top))
        })).toBe(true)
      }
    }
  })
}

test('the interval explains missing and ambiguous waves without math', async ({ page }) => {
  await page.goto('./#buoy-measurements')
  const section = lesson(page)
  const selected = section.locator('.frequency-results [aria-current=true]')
  await expect(section.getByText(/At 1 s.*0.71 m.*0.50 m.*1.21 m/)).toBeVisible()
  await expect(selected.locator('td')).toHaveText(['8 s and 4 s', '0.125 Hz and 0.25 Hz'])
  await radio(page, 2).check()
  for (const duration of durations) {
    await radio(page, duration).check()
    await expect(section.getByText(/adds zero at every reading/)).toBeVisible()
    await expect(section.locator('.evidence tbody td:nth-child(3)')).toHaveText(Array(4).fill('0.00'))
    await expect(selected.locator('td')).toHaveText(['8 s alone', '0.125 Hz'])
  }
  await expect(section.getByText(/24 readings instead of 12/)).toBeVisible()
  await radio(page, 3).check()
  for (const column of [2, 3]) {
    await expect(section.locator(`.evidence tbody td:nth-child(${column})`)).toHaveText(['0.00', '0.21', '-1.00'])
  }
  await expect(section.getByText(/aliasing/)).toBeVisible()
  await expect(section.getByText(/At 1 s.*1.21 m.*0.46 m/)).toBeVisible()
  await expect(selected.locator('td')).toHaveText(['8 s and 12 s', '0.125 Hz and about 0.083 Hz'])
  await expect(section.getByText(/How can the FFT find/)).toBeVisible()
  await expect(section.locator('details[open]')).toHaveCount(0)
})

test('the sampling rate changes while wave frequencies stay fixed', async ({ page }) => {
  await page.goto('./#buoy-measurements')
  const section = lesson(page)
  await section.locator('summary').last().click()
  await expect(section.getByText(/cycles per second.*readings per second/)).toBeVisible()
  await expect(section.getByText(/one reading per second.*0\.5 Hz/)).toBeVisible()
  await radio(page, 2).check()
  await expect(section.getByText(/Nyquist frequency of 0\.25 Hz/)).toBeVisible()
  await expect(section.getByText(/8-second wave repeats at 0\.125 Hz.*4-second wave repeats at 0\.25 Hz/)).toBeVisible()
})

test('duration refines the grid while the alias stays fixed', async ({ page }) => {
  await page.goto('./#buoy-measurements')
  const section = lesson(page)
  const math = section.locator('summary').last()
  await radio(page, 3).check()
  await math.click()
  for (const duration of durations) {
    await radio(page, duration).check()
    await expect(math).toContainText(`Every 3 s for ${duration} s`)
    for (const text of [`${duration} s ÷ 3 s = ${duration / 3} readings`, 'Rate = 1 ÷ 3 s = 1/3 Hz',
      'Nyquist = 1/3 Hz ÷ 2 = 1/6 Hz', '1/3 Hz − 1/4 Hz = 1/12 Hz', `1/3 Hz ÷ ${duration / 3} = 1/${duration} Hz`]) {
      await expect(section.getByText(text, { exact: false })).toBeVisible()
    }
  }
  await math.click()
  await section.locator('summary').first().click()
  await math.click()
  await expect(radio(page, 3)).toBeChecked()
  await expect(radio(page, 48)).toBeChecked()
  await expect(section.locator('.readings').getByRole('cell')).toHaveCount(16)
})

test.describe('manual sampling', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' })
  for (const width of [320, 1280]) {
    test(`keyboard, touch and pointer with expanded results at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('./#buoy-measurements')
      const section = lesson(page)
      await page.keyboard.press('Tab')
      await expect(radio(page, 1)).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(radio(page, 2)).toBeFocused()
      await expect(radio(page, 2)).toHaveCSS('outline-style', 'solid')
      await page.keyboard.press('Tab')
      await expect(radio(page, 24)).toBeFocused()
      const showMotion = section.getByRole('checkbox', { name: 'Show continuous motion' })
      await page.keyboard.press('Tab')
      await expect(showMotion).toBeFocused()
      const dots = section.locator('circle')
      const positions = () => dots.evaluateAll(nodes => nodes.map(n => [n.getAttribute('cx'), n.getAttribute('cy')]))
      const before = await positions()
      await showMotion.press('Space')
      await expect(section.locator('polyline')).toHaveCount(0)
      await expect(section.getByRole('img')).toHaveAccessibleName(/Continuous motion is hidden/)
      expect(await positions()).toEqual(before)
      await radio(page, 48).tap()
      await radio(page, 3).click()
      await expect(section.getByRole('status')).toHaveText('Every 3 s for 48 s · 16 readings from 0 to 45 s')
      await expect(section.locator('polyline')).toHaveCount(0)
      await expect(dots).toHaveCount(16)
      await showMotion.tap()
      await expect(section.locator('polyline').first()).toBeVisible()
      for (const summary of await section.locator('summary').all()) {
        await summary.press('Enter')
        await expect(summary).toBeFocused()
      }
      await expect(section.locator('.readings')).toHaveAccessibleName('Combined elevation every 3 s over 48 s')
      await expect(section.getByRole('row', { name: '6 s -1.00 m', exact: true })).toBeVisible()
      await expect(section.getByText(/alias frequency/)).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  }
})
