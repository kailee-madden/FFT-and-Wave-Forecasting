type Complex = { re: number, im: number }

// Split 24 → 12 → 6 → 3. At each leaf use the cube roots of unity.
function transform(x: number[]): Complex[] {
  if (x.length === 3) {
    const [a, b, c] = x
    const re = a - (b + c) / 2
    const im = Math.sqrt(3) * (c - b) / 2
    return [{ re: a + b + c, im: 0 }, { re, im }, { re, im: -im }]
  }

  const even = transform(x.filter((_, n) => n % 2 === 0))
  const odd = transform(x.filter((_, n) => n % 2 === 1))
  const bins = new Array<Complex>(x.length)
  odd.forEach(({ re, im }, k) => {
    const angle = -2 * Math.PI * k / x.length
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const real = re * cos - im * sin
    const imaginary = re * sin + im * cos
    bins[k] = { re: even[k].re + real, im: even[k].im + imaginary }
    bins[k + even.length] = { re: even[k].re - real, im: even[k].im - imaginary }
  })
  return bins
}

export function fft24(samples: number[]) {
  if (samples.length !== 24) throw new RangeError('Expected 24 readings')
  return transform(samples)
}

// One reading per second. Only interior bins have a negative-frequency partner.
export function spectrum(samples: number[]) {
  const coefficients = fft24(samples)
  const last = samples.length / 2
  const bins = coefficients.slice(0, last + 1).map(({ re, im }, k) => ({
    frequency: k / samples.length,
    amplitude: Math.hypot(re, im) * (k === 0 || k === last ? 1 : 2) / samples.length,
  }))
  return { coefficients, bins }
}

// At DC and Nyquist the sine vanishes at every reading. Use the cosine there.
export function compare(samples: number[], k: number) {
  const endpoint = k === 0 || k === samples.length / 2
  const angle = (n: number) => 2 * Math.PI * k * n / samples.length
  const test = (n: number) => endpoint ? Math.cos(angle(n)) : Math.sin(angle(n))
  const products = samples.map((x, n) => x * test(n))
  const total = products.reduce((sum, product) => sum + product, 0)
  return { endpoint, test, products, total }
}
