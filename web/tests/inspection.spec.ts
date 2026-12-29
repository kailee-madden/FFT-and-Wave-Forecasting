import { test, expect } from '@playwright/test'

for (const width of [320,1280]) {
  test(`keyboard walkthrough at ${width}`, async ({page}) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./')
    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect(page.locator("h2")).toBeFocused()
    await page.keyboard.press("Tab")
    await page.keyboard.press("ArrowRight")
    const slider = page.getByRole('slider')
    await expect(slider).toBeFocused()
    await expect(slider).toBeInViewport()
    await expect(slider).toHaveCSS('outline-style', 'solid')
    await expect(slider).toHaveAttribute('aria-valuetext', '2.5 seconds, elevation 0.92 meters')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.locator('summary')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.keyboard.press('Shift+Tab')
    await page.screenshot({path: test.info().outputPath('guide.png'),fullPage:true})
  })
}

for (const width of [320, 1280]) {
  test(`slider follows the time axis at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./#buoy-trace')
    const slider = page.getByRole('slider')
    await slider.scrollIntoViewIfNeeded()
    const box = (await slider.boundingBox())!
    const plot = (await page.locator('.plot').boundingBox())!
    const radius = await slider.evaluate(input => parseFloat(getComputedStyle(input).getPropertyValue('--radius')))
    for (const t of [0, 2, 4, 6, 8]) {
      const tick = page.locator('.plot g').filter({ hasText: new RegExp('^' + t + '$') }).first()
      const x = plot.x + Number(await tick.locator('line').getAttribute('x1'))
      await page.mouse.click(x, box.y + box.height / 2)
      await expect(slider).toHaveValue(String(t))
      const thumb = box.x + radius + (box.width - 2 * radius) * t / 8
      const marker = (await page.locator('.plot circle').boundingBox())!
      expect(Math.abs(thumb - marker.x - marker.width / 2)).toBeLessThan(1)
    }
  })
}
