import { superposition } from './superposition'

export const intervals = [1, 2, 3] as const
export const durations = [24, 48] as const

export function sampleRecord(interval: typeof intervals[number], duration: typeof durations[number]) {
  const readings = Array.from({ length: duration / interval }, (_, index) => {
    const time = index * interval
    return { time, ...superposition(time, 0) }
  })
  const rate = 1 / interval
  return { interval, duration, readings, rate, nyquist: rate / 2, spacing: rate / readings.length }
}

export function alternativeSum(time: number) {
  return superposition(time, 0).long - 0.5 * Math.sin(2 * Math.PI * time / 12)
}
