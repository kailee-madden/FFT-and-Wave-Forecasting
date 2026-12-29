import { expect, test } from '@playwright/test'
import { phaseOffset, superposition } from '../src/superposition'
import { elevation, formatElevation } from '../src/wave'

test('a delay shifts phase backwards at the original crest', () => {
  for (const [delay, phase, total] of [[0, 0, 1], [1, -Math.PI/2, 1.5], [3, -3*Math.PI/2, .5], [4, -2*Math.PI, 1]]) {
    expect(phaseOffset(delay)).toBeCloseTo(phase, 12)
    expect(superposition(2, delay).sum).toBeCloseTo(total, 12)
  }
})

test('both contributions add before rounding across the entire trace', () => {
  for (let i = 0; i <= 160; i++) {
    const t = i / 20
    for (let delay = 0; delay <= 4; delay += .5) {
      const { long, short, sum } = superposition(t, delay)
      expect(long).toBe(elevation(t))
      expect(short).toBeCloseTo(.5 * Math.sin(Math.PI * (t - delay) / 2), 12)
      expect(sum).toBe(long + short)
      if (delay === 4) {
        expect(short).toBeCloseTo(superposition(t, 0).short, 12)
        expect(sum).toBeCloseTo(superposition(t, 0).sum, 12)
      }
    }
  }
  expect(formatElevation(superposition(0, 2).short)).toBe('0.00')
})

test.use({ hasTouch: true, reducedMotion: 'reduce' })

test('delay and signed readings stay synchronized across inputs', async ({ page }) => {
  await page.goto('./#wave-superposition')
  const lesson = page.locator('section[aria-labelledby="wave-superposition"]')
  const slider = lesson.getByRole('slider', {name: 'Delay the 4-second wave (s)'})
  const output = lesson.locator('output')
  const dot = lesson.locator('circle').last()
  await page.keyboard.press('Tab')
  await expect(slider).toBeFocused()
  await expect(slider).toHaveCSS('outline-style', 'solid')
  const initial = Number(await dot.getAttribute('cy'))
  async function check(delay: number, short: string, total: string) {
    await expect(slider).toHaveValue(String(delay))
    await expect(slider).toHaveAttribute('aria-valuetext',
      `${delay} second${delay === 1 ? '' : 's'} delay. At 2 seconds, long wave 1.00 meters, short wave ${short.replace('−', 'minus ')} meters, combined ${total} meters`)
    await expect(output).toContainText(`Delay ${delay} s · Total at 2 s = ${total} m`)
    await expect(output).toContainText(`4-second wave ${short} m`)
  }
  await check(0, '0.00', '1.00')
  await slider.press('ArrowRight')
  await check(.5, '0.35', '1.35')
  await slider.scrollIntoViewIfNeeded()
  const box = (await slider.boundingBox())!
  await page.mouse.click(box.x + box.width / 4, box.y + 22)
  await check(1, '0.50', '1.50')
  expect(Number(await dot.getAttribute('cy'))).toBeLessThan(initial)
  await page.touchscreen.tap(box.x + box.width * .75, box.y + 22)
  await check(3, '−0.50', '0.50')
  expect(Number(await dot.getAttribute('cy'))).toBeGreaterThan(initial)
  await expect(page.locator('#time')).toHaveValue('2')
  await page.locator('#time').press('End')
  await check(3, '−0.50', '0.50')
})

test('phase and addition track the control across disclosure changes', async ({ page }) => {
  await page.goto('./#wave-superposition')
  const lesson = page.locator('section[aria-labelledby="wave-superposition"]')
  const math = lesson.locator('.calculation')
  const slider = lesson.getByRole('slider')
  await expect(math).toBeHidden()
  await expect(lesson.getByText(/How often should a buoy/)).toBeVisible()
  await expect(lesson.getByText('superposition', { exact: true })).toBeVisible()
  const summary = lesson.locator('summary')
  await expect(summary).toHaveText('Explore the math · Delay 0 s')
  await summary.click()
  await expect(math.getByText('Move the delay slider above')).toBeVisible()
  await expect(math).toContainText('sin(π/2) = 1')
  await expect(math).toContainText('sin(π) = 0')
  await expect(math).toContainText('0.5 m × 0 = 0.00 m')
  await expect(math).toContainText('1.00 m + (0.00 m) = 1.00 m')
  await slider.press('ArrowRight')
  await slider.press('ArrowRight')
  await expect(summary).toHaveText('Explore the math · Delay 1 s')
  await expect(math).toContainText('0.5 m × 1 = 0.50 m')
  await expect(math).toContainText('−π/2 radians')
  await expect(math).toContainText('1.00 m + (0.50 m) = 1.50 m')
  await slider.press('ArrowRight')
  await expect(math).toContainText('−3π/4 radians')
  await expect(math).toContainText('≈ 1.35 m')
  await summary.click()
  await expect(summary).toHaveText('Explore the math · Delay 1.5 s')
  await expect(math).toBeHidden()
  await expect(slider).toHaveValue('1.5')
})
