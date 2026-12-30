import { SuperpositionPlot } from './SuperpositionPlot'
import { useState } from 'react'
import { Experiment } from './Experiment'
import { observationTime, phaseOffset, shortPeriod, superposition } from './superposition'
import { formatElevation } from './wave'

function angleLabel(radians: number) {
  const sign = radians < 0 ? '−' : ''
  const quarters = Math.round(Math.abs(radians) * 4 / Math.PI)
  if (!quarters) return '0'
  if (quarters === 8) return sign + '2π'
  if (quarters === 4) return sign + 'π'
  const denominator = quarters % 2 ? 4 : 2
  const numerator = quarters * denominator / 4
  return sign + (numerator === 1 ? '' : numerator) + 'π/' + denominator
}

export function WaveSuperposition() {
  const [delay, setDelay] = useState(0)
  const sample = superposition(observationTime, delay)
  const long = formatElevation(sample.long)
  const short = formatElevation(sample.short).replace('-', '−')
  const total = formatElevation(sample.sum)
  const phase = phaseOffset(delay)
  const shortAngle = angleLabel(Math.PI + phase)
  const exact = Number.isInteger(delay)
  const sine = exact ? String(Math.round(sample.short / 0.5)).replace('-', '−') : null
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
      <p>Add the two waves’ elevations at the same instant to get the buoy’s reading.
        This is called <b>superposition</b>. A wave above the mean adds to the reading,
        and a wave below the mean subtracts from it.</p>
      <p>With a 1-second delay, two crests meet
        and the buoy rises to 1.50 m. With a 3-second delay, a trough meets the first crest
        and brings the reading down to 0.50 m.</p>
      <p>Delaying the shorter wave moves its crests to the right. Both periods stay the same.
        The long wave still completes one cycle in 8 seconds (0.125 Hz) and the short wave
        completes two in that time (0.25 Hz). After a full 4-second delay the curves line up
        exactly as they started.</p>
      <p>How often should a buoy take readings to capture both rhythms?</p>
    </>}
    mathSummary={`Explore the math · Delay ${delay} s`}
    math={<div className="calculation">
      <p style={{ gridColumn: '1 / -1', margin: 0 }}>
        <b>Move the delay slider above</b> to update the shorter wave’s phase, its elevation
        and the sum below. We always compare the waves at 2 seconds, when the longer wave is at its crest.
      </p>
      <div>
        <h3>From delay to phase</h3>
        <p>Phase tells us where we are in a cycle. A full turn is 2π radians.
          A delay of <i>d</i> seconds puts the shorter wave <i>d</i>/4 cycles behind,
          so its phase offset φ is negative for a positive delay.</p>
        <div className="equation">φ = −2π × {delay} s / 4 s<br />= {angleLabel(phase)} radians</div>
        <p>At any time <i>t</i> in seconds, divide the time by each wave’s period
          to get the number of cycles. Multiply by 2π to get radians.
          Only the 4-second wave gets the phase offset.</p>
        <div className="equation">
          1 m × sin(2π<i>t</i> / 8)<br />
          + 0.5 m × sin(2π<i>t</i> / 4 + φ)
        </div>
      </div>
      <div>
        <h3>Add the elevations at 2 s</h3>
        <p>Amplitude tells us how far a wave can rise above the mean. Elevation tells us
          where it is right now. Multiply each amplitude by the sine of its angle at 2 seconds.</p>
        <p><b>8-second wave.</b> At 2 seconds, this wave is a quarter of the way through
          its cycle, right at the crest.</p>
        <div className="equation">
          2π × 2 / 8 = π/2<br />
          sin(π/2) = 1<br />
          1 m × 1 = {long} m
        </div>
        <p><b>4-second wave.</b> {delay === 0
          ? 'With no delay, this wave is halfway through its cycle. It has returned to the mean, so its elevation is zero even though its amplitude is 0.5 m.'
          : 'At 2 seconds, the angle before the delay is π. Add the phase offset to find the new angle.'}</p>
        <div className="equation">
          2π × 2 / 4 = π<br />
          {delay !== 0 && <>π + ({angleLabel(phase)}) = {shortAngle}<br /></>}
          {exact ? <>sin({shortAngle}) = {sine}<br />
            0.5 m × {sine === '−1' ? '(−1)' : sine} = {short} m</>
            : <>0.5 m × sin({shortAngle}) ≈ {short} m</>}
        </div>
        <p><b>Superposition.</b> Add the two elevations at 2 seconds.
          {!exact && ' Round only after adding.'}</p>
        <div className="equation">{long} m + ({short} m) {exact ? '=' : '≈'} {total} m</div>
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
