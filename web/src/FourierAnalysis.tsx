import { useRef, useState } from 'react'
import { Experiment } from './Experiment'
import { compare, spectrum } from './fourier'
import { sampleRecord } from './sampling'
import { MatchPlot, SpectrumPlot } from './SpectrumPlot'
import { formatElevation } from './wave'

const samples = sampleRecord(1, 24).readings.map(reading => reading.sum)
const { bins, coefficients } = spectrum(samples)
const last = bins.length - 1

export function FourierAnalysis() {
  const [k, setFrequency] = useState(2)
  const [tested, setTested] = useState(() => new Set([2]))
  const slider = useRef<HTMLInputElement>(null)
  const complete = tested.size === bins.length

  function select(next: number) {
    setFrequency(next)
    setTested(previous => new Set(previous).add(next))
  }

  const comparison = compare(samples, k)
  const { endpoint, total } = comparison
  const { frequency, amplitude } = bins[k]
  const hz = frequency.toFixed(3)
  const peaks = bins.filter((bin, index) => tested.has(index) && bin.amplitude > 1e-10)
  const { re, im } = coefficients[k]
  const magnitude = Math.hypot(re, im)
  const cycles = k === 1 ? '1 cycle' : k + ' cycles'

  return <Experiment
    prediction="Does the buoy rise and fall every 12 seconds? Let’s draw what that rhythm would look like and compare it with the readings."
    source="Illustration"
    caption="The dots show what the buoy recorded. We draw the orange line ourselves, using a simple sine wave. It starts with two cycles in 24 seconds, one every 12 seconds. The slider changes only our guess."
    result={<>
      <output htmlFor="frequency" aria-atomic="true">
        {`${hz} Hz · ${tested.size} of ${bins.length} shown`}<br />
        {`Sum ${formatElevation(total)} m · Amplitude ${amplitude.toFixed(2)} m`}
      </output>
      <div className="sweep-actions">
        <button disabled={complete} onClick={() => setTested(new Set(bins.keys()))}>Show full spectrum</button>
        <button onClick={() => { setFrequency(2); setTested(new Set([2])) }}>Start over</button>
      </div>
      <div role="region" aria-label="Peaks found" aria-live="polite" aria-atomic="true">
        {peaks.length === 0 && <p>No peaks yet. The dots along the bottom are frequencies with zero amplitude.</p>}
        {peaks.map(bin => <p key={bin.frequency}>
          {`${bin.frequency.toFixed(3)} hertz · ${1 / bin.frequency} seconds · ${bin.amplitude.toFixed(2)} meters`}
        </p>)}
      </div>
      <h3>Why is the ring at {amplitude.toFixed(2)} m?</h3>
      <p>Start with one bar. <b>At 6 seconds</b> the buoy reads −1.00 m. The line is at {formatElevation(comparison.test(6))}.
      {' '}Multiply them to get {formatElevation(comparison.products[6])} m, so
      {' '}{Math.abs(comparison.products[6]) < 1e-10 ? 'there’s no bar here.' :
        comparison.products[6] > 0 ? 'the bar points up.' : 'the bar points down.'}</p>
      <p>Now add all 24 bars. If the guessed rhythm is present, the contributions can build up
        across the whole record. {amplitude < 1e-10
          ? 'Here the bars balance out. This frequency contributes nothing to the record.'
          : `The sum is positive. This wave repeats every ${1 / frequency} seconds.`}</p>
      {endpoint ? <p>{k === 0
        ? 'At zero frequency the line stays at +1. Adding all the readings checks for a shift in the mean level.'
        : 'At half a hertz the line alternates between +1 and −1 at the dots. This tests whether alternate readings consistently differ.'}</p> :
        <p>The fast Fourier transform (FFT) also checks a second wave shifted by a quarter cycle, so it can catch a rhythm
        that starts at a different point. For these readings the second test adds nothing.
        {amplitude > 1e-10 && ` A one-meter wave at this frequency aligned with our line would give a sum of 12. Divide ${formatElevation(total)} by 12 to get the peak height of ${amplitude.toFixed(2)} m.`}</p>}
      {complete && <p>The FFT computes all these matches together.
        You can read both rhythms from the peaks. How could we use just one of them to recover a wave?</p>}
    </>}
    mathSummary="How does a match become a peak?"
    math={<div className="calculation">
      <div>
        <h3>Test one frequency</h3>
        <p>Bin k = {k} tests {cycles} in 24 seconds. Let x[n] be the elevation in meters at second n,
          from 0 through 23. The test angle in radians is θ = 2πkn / 24.</p>
        <p>The discrete Fourier transform (DFT) uses two tests a quarter cycle apart so it can
          detect a wave at any starting phase. Add the products for each test.</p>
        <p className="equation">C = Σ x[n] cos θ = {formatElevation(re)}<br />
          S = Σ x[n] sin θ = {formatElevation(-im)}</p>
        <p>The bars show the {endpoint ? 'cosine because every sine sample is zero at this frequency' :
          'sine because both waves in this example start at zero and the cosine sum cancels'}.
          The complex coefficient combines both sums, with i² = −1.</p>
        <p className="equation">X[{k}] = C − iS = {magnitude < 1e-10 ? '0' : '−' + magnitude.toFixed(0) + 'i'}</p>
      </div>
      <div>
        <h3>Convert to meters</h3>
        <p>The magnitude is √(C² + S²). Divide by 24 readings.
          {endpoint ? ' This bin has no separate negative-frequency partner.' :
            ` Bin ${24 - k} has the same magnitude at the opposite frequency. Count both to get the one-sided amplitude.`}</p>
        <p className="equation">{endpoint ? '' : '2 × '}{magnitude.toFixed(2)} / 24 = {amplitude.toFixed(2)} m</p>
        <h3>How the FFT saves work</h3>
        <p>Split the readings into even and odd indices. For example, bins 6 and 18 use the same
          weights at even indices and opposite weights at odd ones. Add the two weighted sums
          for bin 6 and subtract them for bin 18. The FFT reuses these smaller transforms
          across all the pairs.</p>
      </div>
    </div>}
  >
    <p>How well does the guess fit? We use the line as a weight between −1 and +1. Multiply each reading by that weight at the same instant.
      When both are above zero or both below, the bar points up. When they’re on opposite sides,
      it points down.</p>
    <MatchPlot samples={samples} {...comparison} />
    <h3>Build the spectrum</h3>
    <p>Each new guess adds a dot to the spectrum. Its position shows the frequency. Its height
      shows the amplitude we found by adding up the bars. Move the slider or tap the chart.
      Try three cycles, then four. Watch the ring move while the earlier dots stay put.</p>
    <label className="time-control spectrum-control">
      Your guess <span aria-hidden="true">· {cycles} in 24 s</span>
      <input ref={slider} id="frequency" type="range" min="0" max={last} value={k}
        aria-valuetext={`${hz} hertz, ${cycles} in 24 seconds, amplitude ${amplitude.toFixed(2)} meters`}
        onChange={event => select(event.currentTarget.valueAsNumber)} />
    </label>
    <SpectrumPlot bins={bins} selected={k} tested={tested} onSelect={next => {
      select(next)
      slider.current?.focus({ preventScroll: true })
    }} />
  </Experiment>
}
