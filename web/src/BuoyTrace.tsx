import { useState } from 'react'
import { Experiment } from './Experiment'
import { Plot, plotInsets } from './Plot'
import { elevation, formatElevation, period } from './wave'

function Calculation({ time, value }: { time: number, value: string }) {
  return <div className="calculation">
    <div>
      <h3>Wave height</h3>
      <p>Subtract the trough elevation from the crest elevation. Both readings use the same zero.</p>
      <div className="equation">1 m − (−1 m) = 2 m</div>
      <h3>Frequency</h3>
      <p>The period <i>T</i> tells us how long one cycle takes. Frequency <i>f</i> counts cycles
        per second, measured in hertz (Hz).</p>
      <div className="equation"><i>f</i> = 1 / <i>T</i> = 1 / ({period} s) = {1 / period} Hz</div>
    </div>
    <div>
      <h3>Elevation at {time} s</h3>
      <p>For this idealized wave, we use a sine curve to calculate the marker’s position.</p>
      <div className="equation" role="math" aria-label="y of t equals A times the sine of two pi times t divided by T">
        <i>y</i>(<i>t</i>) = <i>A</i> sin
        <span className="argument">(<span className="fraction"><span>2π<i>t</i></span><i>T</i></span>)</span>
      </div>
      <dl>
        <dt>y(t)</dt><dd>Elevation in meters</dd>
        <dt>A</dt><dd>Amplitude, 1 m above the mean at the crest</dd>
        <dt>T</dt><dd>Period, {period} s for one full wave</dd>
        <dt>t</dt><dd>Selected time, {time} s</dd>
      </dl>
      <p>At {time} s, the buoy has completed {time / period * 100}% of a cycle.
        Multiply that fraction of a turn by 2π to get the angle in radians.</p>
      <div className="equation">1 m × sin({2 * time / period}π) {Number.isInteger(time / 2) ? '=' : '≈'} {value.replace('-', '−')} m</div>
    </div>
  </div>
}

export function BuoyTrace() {
  const [time, setTime] = useState(2)
  const meters = elevation(time)
  const value = formatElevation(meters)
  const belowCrest = formatElevation(elevation(2) - meters)
  return <Experiment
    prediction="The buoy rises 1 meter above the mean. Does that make this a 1-meter wave? Move the slider from the crest at 2 seconds to the trough at 6 seconds and compare the two readings."
    source="Illustration"
    caption="The line follows one buoy over time at a fixed location."
    result={<>
      <output htmlFor="time">
        <span id="reading">Time {time} s · Elevation {value} m</span>
        <span className="comparison">{time === 2 ? 'At the crest' : time === 6
          ? 'At the trough, 2.00 m below the crest'
          : `${belowCrest} m below the crest`}</span>
      </output>
      <p>Zero marks the mean water level. Positive readings are above it and negative readings are below it.
        At 4 seconds the buoy is back at zero, but it’s only halfway down.</p>
      <p>At 6 seconds the buoy reaches the trough, 1 meter below the mean. From crest to trough,
        <b> this wave is 2 meters high.</b></p>
      <p>Now look at the time axis. One full cycle takes 8 seconds. What would the buoy record
        if a second wave rose and fell twice as often?</p>
    </>}
    math={<Calculation time={time} value={value} />}
  >
    <Plot time={time} meters={meters} />
    <label className="time-control" style={{ marginLeft: plotInsets.left, marginRight: plotInsets.right }}>
      <input aria-describedby="reading" id="time" type="range" min="0" max={period} step="0.5" value={time}
        aria-valuetext={`${time} seconds, elevation ${value} meters`}
        onChange={event => setTime(event.currentTarget.valueAsNumber)} />
      Select time (s)
    </label>
  </Experiment>
}
