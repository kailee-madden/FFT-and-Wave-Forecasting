import { expect, test } from '@playwright/test'
import { elevation, formatElevation } from '../src/wave'

test('one full cycle in meters without negative zero', () => {
  expect([0, 2, 4, 6, 8].map(elevation)).toEqual([0, 1, 0, -1, 0])
  for (const value of [0, -0, -0.0001, elevation(4), elevation(8)]) {
    expect(formatElevation(value)).toBe('0.00')
  }
})
