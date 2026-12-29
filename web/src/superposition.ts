import { elevation } from './wave'

export const shortPeriod = 4
export const observationTime = 2

export function phaseOffset(delay: number) {
  return -2 * Math.PI * delay / shortPeriod
}

export function superposition(time: number, delay: number) {
  const long = elevation(time)
  const short = 0.5 * Math.sin(2 * Math.PI * time / shortPeriod + phaseOffset(delay))
  return { long, short, sum: long + short }
}
