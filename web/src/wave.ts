export const period = 8

export function elevation(time: number) {
  const meters = Math.sin(2 * Math.PI * time / period)
  return Math.abs(meters) < 1e-12 ? 0 : meters
}

export function formatElevation(meters: number) {
  const rounded = meters.toFixed(2)
  return rounded === '-0.00' ? '0.00' : rounded
}
