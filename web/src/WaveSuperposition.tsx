import { SuperpositionPlot } from './SuperpositionPlot'
import { useState } from 'react'
import { Experiment } from './Experiment'
import { observationTime, phaseOffset, shortPeriod, superposition } from './superposition'
import { formatElevation } from './wave'

function phaseLabel(delay: number) {
  const quarters = Math.round(-phaseOffset(delay) * 4 / Math.PI)
  if (!quarters) return '0'
  if (quarters === 8) return '−2π'
  if (quarters === 4) return '−π'
  const denominator = quarters % 2 ? 4 : 2
  const numerator = quarters * denominator / 4
  return '−' + (numerator === 1 ? '' : numerator) + 'π/' + denominator
}

export function WaveSuperposition() {
  const [delay, setDelay] = useState(0)
  const sample = superposition(observationTime, delay)
  const long = formatElevation(sample.long)
  const short = formatElevation(sample.short).replace('-', '−')
  const total = formatElevation(sample.sum)
  const reading = `At 2 seconds, long wave ${long} meters, short wave ${short.replace('−', 'minus ')} meters, combined ${total} meters`

  return <Experiment
    prediction="What does the buoy record when a second wave rises and falls twice as often? Try a delay of 1 second, then 3 seconds. Which puts the buoy higher at the 2-second mark?"
    source="Illustration"
    caption="Follow the dots down to see how the two waves add up at the same instant."
    result={<>
      <output htmlFor="delay" id="delay-reading">
        Delay {delay} s · Total at 2 s = {total} m
        <span className="comparison contributions">
          <span>8-second wave {long} m</span>
          <span>4-second wave {short} m</span>
        </span>
      </output>
      <p>The buoy records the sum of both elevations. With a 1-second delay, two crests meet
        and the buoy rises to 1.50 m. With a 3-second delay, a trough meets the first crest
        and brings the reading down to 0.50 m.</p>
      <p>Delaying the shorter wave moves its crests to the right. Both periods stay the same.
        After a full 4-second delay the curves line up exactly as they started.</p>
      <p>How often should a buoy take readings to capture both rhythms?</p>
    </>}
    math={<div className="calculation">
      <div>
        <h3>From delay to phase</h3>
        <p>Phase tells us where we are in a cycle. A full turn is 2π radians.
          A delay of <i>d</i> seconds puts the shorter wave <i>d</i>/4 cycles behind,
          so its phase offset φ is negative for a positive delay.</p>
        <div className="equation">φ = −2π × {delay} s / 4 s<br />= {phaseLabel(delay)} radians</div>
      </div>
      <div>
        <h3>Add the elevations at 2 s</h3>
        <p>At time <i>t</i> in seconds, each sine uses its own period.
          The amplitudes are 1 m and 0.5 m. Only the shorter wave gets the offset.</p>
        <div className="equation">
          1 m × sin(2π<i>t</i> / 8)<br />
          + 0.5 m × sin(2π<i>t</i> / 4 + φ)
        </div>
        <p>At 2 s the first angle is π/2 and the second is π + φ. Add before rounding.</p>
        <div className="equation">{long} m + ({short} m) {Number.isInteger(delay) ? '=' : '≈'} {total} m</div>
      </div>
    </div>}
  >
    <SuperpositionPlot delay={delay} />
    <label className="time-control delay-control">
      Delay the 4-second wave (s)
      <input id="delay" aria-describedby="delay-reading" type="range" min="0" max={shortPeriod} step="0.5" value={delay}
        aria-valuetext={`${delay} second${delay === 1 ? '' : 's'} delay. ${reading}`}
        onChange={event => setDelay(event.currentTarget.valueAsNumber)} />
    </label>
  </Experiment>
}
