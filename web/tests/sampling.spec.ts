import { expect, test } from '@playwright/test'
import { alternativeSum, durations, intervals, sampleRecord } from '../src/sampling'

test('records start at zero and exclude the end boundary', () => {
  for (const interval of intervals) {
    const first = sampleRecord(interval, 24).readings
    for (const duration of durations) {
      const { readings } = sampleRecord(interval, duration)
      expect(readings).toHaveLength(duration / interval)
      expect(readings[0]).toMatchObject({ time: 0, sum: 0 })
      expect(readings.at(-1)?.time).toBe(duration - interval)
      expect(readings.slice(0, first.length)).toEqual(first)
    }
  }
  const { readings } = sampleRecord(1, 24)
  expect(readings[1].sum).toBeCloseTo(1.20710678, 7)
  expect(readings[2].sum).toBeCloseTo(1)
})

test('interval sets the frequency limit and duration sets the grid', () => {
  for (const duration of durations) {
    for (const interval of intervals) {
      const record = sampleRecord(interval, duration)
      expect(record.rate).toBe(1 / interval)
      expect(record.nyquist).toBe(1 / (2 * interval))
      expect(record.spacing).toBeCloseTo(1 / duration, 12)
    }
    for (const { short } of sampleRecord(2, duration).readings)
      expect(short).toBeCloseTo(0, 12)
    for (const { time, sum } of sampleRecord(3, duration).readings)
      expect(sum).toBeCloseTo(alternativeSum(time), 12)
  }
  expect(alternativeSum(1)).toBeCloseTo(0.46)
  expect(sampleRecord(1, 24).readings[1].sum - alternativeSum(1)).toBeCloseTo(0.75)
})
