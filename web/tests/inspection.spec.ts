import { test, expect, type Page } from '@playwright/test'

const intro = (page: Page) => page.locator('section[aria-labelledby="buoy-trace"]')

for (const width of [320,1280]) {
  test(`keyboard walkthrough at ${width}`, async ({page}) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./')
    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect(intro(page).locator("h2")).toBeFocused()
    await page.keyboard.press("Tab")
    await page.keyboard.press("ArrowRight")
    const slider = intro(page).getByRole('slider')
    await expect(slider).toBeFocused()
    await expect(slider).toBeInViewport()
    await expect(slider).toHaveCSS('outline-style', 'solid')
    await expect(slider).toHaveAttribute('aria-valuetext', '2.5 seconds, elevation 0.92 meters')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(intro(page).locator('summary')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.keyboard.press('Shift+Tab')
    await page.screenshot({path: test.info().outputPath('guide.png'),fullPage:true})
  })
}

for (const width of [320, 1280]) {
  test(`slider follows the time axis at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./#buoy-trace')
    const slider = intro(page).getByRole('slider')
    await slider.scrollIntoViewIfNeeded()
    const box = (await slider.boundingBox())!
    const plot = (await intro(page).locator('.plot').boundingBox())!
    const radius = await slider.evaluate(input => parseFloat(getComputedStyle(input).getPropertyValue('--radius')))
    for (const t of [0, 2, 4, 6, 8]) {
      const tick = intro(page).locator('.plot g').filter({ hasText: new RegExp('^' + t + '$') }).first()
      const x = plot.x + Number(await tick.locator('line').getAttribute('x1'))
      await page.mouse.click(x, box.y + box.height / 2)
      await expect(slider).toHaveValue(String(t))
      const thumb = box.x + radius + (box.width - 2 * radius) * t / 8
      const marker = (await intro(page).locator('.plot circle').boundingBox())!
      expect(Math.abs(thumb - marker.x - marker.width / 2)).toBeLessThan(1)
    }
  })
}

for (const width of [320, 1280]) {
  test(`superposition markers and cycles at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./#wave-superposition')
    const plot = page.locator('section[aria-labelledby="wave-superposition"] svg')
    const curves = plot.locator('polyline')
    const slider = page.locator('#delay')
    const traces = () => curves.evaluateAll(lines => lines.map(l => l.getAttribute('points')))
    const initial = await traces()
    expect(initial).toHaveLength(3)
    await slider.press('ArrowRight')
    const shifted = await traces()
    expect(shifted[0]).toEqual(initial[0])
    expect(shifted[1]).not.toEqual(initial[1])
    expect(shifted[2]).not.toEqual(initial[2])
    const tick = plot.locator('g').filter({ hasText: /^2$/ }).locator('line')
    for (const dot of await plot.locator('circle').all()) {
      await expect(dot).toHaveAttribute('cx', (await tick.getAttribute('x1'))!)
    }
    await slider.press('End')
    expect(await traces()).toEqual(initial)
    for (const summary of await page.locator('summary').all()) await summary.click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({ path: test.info().outputPath('expanded.png'), fullPage: true })
  })
}

test('Chromium exposes the focused readings to assistive technology', async ({ page }) => {
  await page.goto('./#buoy-trace')
  const session = await page.context().newCDPSession(page)
  async function focusedDescription() {
    const { nodes } = await session.send('Accessibility.getFullAXTree')
    const slider = nodes.find(node => node.role?.value === 'slider' &&
      node.properties?.some(prop => prop.name === 'focused' && prop.value.value))
    return slider?.description?.value
  }
  await page.keyboard.press('Tab')
  await expect.poll(focusedDescription).toBe('Time 2 s · Elevation 1.00 m')
  await page.locator('#delay').press('End')
  await expect.poll(focusedDescription).toContain('Total at 2 s = 1.00')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect.poll(focusedDescription).toMatch(/Delay 3 s .*Total at 2 s = 0.50\s+m.*8-second wave 1.00 m.*4-second wave −0.50 m/)
})
