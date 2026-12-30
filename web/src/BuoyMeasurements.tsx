import { useState } from 'react'
import { SamplingPlot } from './SamplingPlot'
import { formatElevation } from './wave'
import { Experiment } from './Experiment'
import { alternativeSum, durations, intervals, sampleRecord } from './sampling'

function frequency(hz: number) {
  return hz === 1 ? '1 Hz' : `1/${Math.round(1 / hz)} Hz`
}

function SamplingMath({ interval, duration, readings, rate, nyquist, spacing }: ReturnType<typeof sampleRecord>) {
  return <div className="calculation">
    <div>
      <h3>Count the readings</h3>
      <p>Divide the duration by the interval. Start at 0 s and stop one interval
        before {duration} s, so the next record can start there.</p>
      <div className="equation">{duration} s ÷ {interval} s = {readings.length} readings</div>
      <p>Wave frequency counts cycles per second. The buoy’s <b>sampling rate</b> counts
        readings per second. Both use hertz (Hz). Changing the interval changes how often
        the buoy measures. The waves keep their original rhythms.</p>
      <p>Half the sampling rate is the <b>Nyquist frequency</b>. A wave at this frequency
        gets exactly two readings per cycle.</p>
      <div className="equation">
        Rate = 1 ÷ {interval} s = {frequency(rate)}<br />
        Nyquist = {frequency(rate)} ÷ 2 = {frequency(nyquist)}
      </div>
      <h3>Space the frequency bins</h3>
      <p>The discrete Fourier transform checks a grid of frequencies called bins.
        Divide the rate by the count to get the spacing, which is also one divided by duration.</p>
      <div className="equation">{frequency(rate)} ÷ {readings.length} = {frequency(spacing)}</div>
      <p>Doubling the duration halves this spacing. A finer grid alone cannot guarantee
        two separate peaks for nearby waves.</p>
    </div>
    <div>
      <h3>Compare each wave with the Nyquist frequency</h3>
      <p>Divide one cycle by its period. The 8-second wave repeats at 0.125 Hz
        and the 4-second wave repeats at 0.25 Hz.</p>
      {interval === 1 && <p>At one reading per second (1 Hz), the Nyquist frequency is 0.5 Hz.
        Both waves fall below it. The buoy takes eight readings per long cycle and four
        per short cycle, enough to capture both rhythms without aliasing.</p>}
      {interval === 2 && <>
        <p>The short wave sits exactly at the Nyquist frequency of 0.25 Hz. Its phase matters.
          With zero delay, reading number n (starting at zero) lands at time 2n seconds.</p>
        <div className="equation">0.5 m × sin(πn) = 0 m</div>
      </>}
      {interval === 3 && <>
        <p>The short wave exceeds {frequency(nyquist)}. Subtract its 0.25 Hz from the
          sampling rate to find the alias frequency.</p>
        <div className="equation">1/3 Hz − 1/4 Hz = {frequency(rate - 0.25)}</div>
        <p>At time 3n seconds, where n counts readings from zero, the 4-second
          sine matches the negative of the 12-second sine.</p>
        <div className="equation">sin(3πn/2) = −sin(πn/2)</div>
        <p>Both have amplitude 0.5 m. Adding the same long wave preserves the match.</p>
      </>}
    </div>
  </div>
}

type RecordData = ReturnType<typeof sampleRecord>

function IntervalResult({ interval, readings }: RecordData) {
  const first = readings[1]
  if (interval === 1) return <>
    <h3>Both waves leave a trace</h3>
    <p>Look at the first four dots. In one cycle of the short wave, the buoy catches
      that wave at the mean, at its crest, back at the mean and at its trough.</p>
    <p>At 1 s, the long wave lifts the buoy {formatElevation(first.long)} m and the short
      wave adds {formatElevation(first.short)} m. Together they give <b>{formatElevation(first.sum)} m</b>.</p>
    <p>Try a 2 s interval. What happens if the buoy skips the crest and the trough every time?</p>
  </>

  const missed = interval === 2
  return <>
    <h3>{missed ? 'The 4-second wave disappears from the readings' : 'A 4-second wave looks like a 12-second wave'}</h3>
    {missed ? <p>The short wave starts at the mean and crosses it every 2 seconds.
      The buoy measures it at exactly those instants, so it adds zero at every reading.
      Look at the first four readings.</p> :
      <p>Imagine replacing the short wave with an upside-down 12-second wave of the same amplitude.
        Keep the 8-second wave. Which pair made these dots?</p>}
    <table className="evidence">
      <caption>{missed ? 'Each wave’s contribution in meters' : 'Combined elevation in meters'}</caption>
      <thead><tr>
        <th scope="col">Time</th>
        {missed ? <><th scope="col">8 s wave</th><th scope="col">4 s wave</th><th scope="col">Sum</th></> :
          <><th scope="col">With 4 s wave</th><th scope="col">With 12 s wave</th></>}
      </tr></thead>
      <tbody>{readings.slice(0, missed ? 4 : 3).map(({ time, long, short, sum }) =>
        <tr key={time}>
          <th scope="row">{time} s</th>
          {missed ? <><td>{formatElevation(long)}</td><td>{formatElevation(short)}</td><td>{formatElevation(sum)}</td></> :
            <><td>{formatElevation(sum)}</td><td>{formatElevation(alternativeSum(time))}</td></>}
        </tr>
      )}</tbody>
    </table>
    {missed ? <>
      <p><b>The readings are exactly what the 8-second wave alone would produce.</b> The short wave
        is still moving between the dots. Starting at its crest instead would catch alternating crests and troughs.</p>
      <p>Try a 3 s interval. Can the dots suggest a wave that was never there?</p>
    </> : <>
      <p>Both pairs match at every reading. When a fast rhythm passes for a slower one
        like this, we call it <b>aliasing</b>. The ocean has no 12-second wave, but the dots alone
        give us no way to rule one out.</p>
      <p>Switch back to a 1 s interval to catch the difference. At 1 s the real pair gives
        1.21 m and the slower alternative gives only {formatElevation(alternativeSum(1))} m.</p>
    </>}
  </>
}

const outcomes = {
  1: { periods: '8 s and 4 s', frequencies: '0.125 Hz and 0.25 Hz', result: 'Both rhythms are present.' },
  2: { periods: '8 s alone', frequencies: '0.125 Hz', result: 'The short wave still contributes zero.' },
  3: { periods: '8 s and 12 s', frequencies: '0.125 Hz and about 0.083 Hz', result: 'The two possible mixtures still match.' },
}

function SamplingConclusion({ interval, duration, readings }: RecordData) {
  const count = readings.length
  return <>
    <h3>Would watching longer help?</h3>
    <p>{duration === 24
      ? `Try 48 s. At this interval you’ll collect ${count * 2} readings instead of ${count}.`
      : `You collected ${count} readings instead of ${count / 2}. The first ${count / 2} are unchanged.`}
      {' '}{outcomes[interval].result} Watching longer adds more dots at the end.
      It can’t fill the gaps between earlier readings.</p>
    <h3>What would the fast Fourier transform (FFT) find?</h3>
    <p>The ocean stayed the same. Every reading was accurate. Yet the 4-second wave
      showed up clearly at one interval, disappeared at another and looked like a 12-second wave
      at the third.</p>
    <table className="frequency-results">
      <caption>Expected FFT results for either record length</caption>
      <thead><tr><th scope="col">Interval</th><th scope="col">Apparent periods</th><th scope="col">Frequencies</th></tr></thead>
      <tbody>{intervals.map(value => <tr key={value} aria-current={value === interval}>
        <th scope="row">{value} s</th><td>{outcomes[value].periods}</td><td>{outcomes[value].frequencies}</td>
      </tr>)}</tbody>
    </table>
    <p>The FFT finds rhythms in the readings. At a 3 s interval,
      it would correctly find a rhythm repeating every 12 seconds. We’d be wrong to conclude
      that a 12-second wave passed the buoy.</p>
    <h3>What did we learn?</h3>
    <p><b>How often we measure</b> determines which rhythms we can capture.{' '}
      <b>How long we watch</b> can help us tell nearby frequencies apart.
      Even a perfect FFT can’t recover a wave that left no trace in the readings.</p>
    <p>Now take the 1-second readings and hide the line. All we have is a list of numbers.
      How can the FFT find the 8-second and 4-second waves in that list?</p>
  </>
}

export function BuoyMeasurements() {
  const [interval, setIntervalSeconds] = useState<typeof intervals[number]>(1)
  const [duration, setDuration] = useState<typeof durations[number]>(24)
  const [showMotion, setShowMotion] = useState(true)
  const record = sampleRecord(interval, duration)

  return <Experiment
    prediction="Can a buoy give us the wrong picture of the ocean even when every reading is accurate?"
    source="Illustration"
    caption="An 8-second wave with a 1 m amplitude overlaps a 4-second wave with a 0.5 m amplitude and a fixed delay of 0 seconds. The line follows their combined motion. Each dot is one reading. Hide the line to see only what the buoy records."
    result={<>
      <output aria-atomic="true">Every {interval} s for {duration} s · {record.readings.length} readings from 0 to {duration - interval} s</output>
      <details>
        <summary>See all {record.readings.length} readings</summary>
        <table className="readings">
          <caption>Combined elevation every {interval} s over {duration} s</caption>
          <thead><tr><th scope="col">Time (s)</th><th scope="col">Elevation (m)</th></tr></thead>
          <tbody>{record.readings.map(({ time, sum }) =>
            <tr key={time}><th scope="row">{time} s</th><td>{formatElevation(sum)} m</td></tr>
          )}</tbody>
        </table>
      </details>
      <div className="sampling-lesson">
        <IntervalResult {...record} />
        <SamplingConclusion {...record} />
      </div>
    </>}
    mathSummary={`Explore the math · Every ${interval} s for ${duration} s`}
    math={<SamplingMath {...record} />}
  >
    <SamplingPlot duration={duration} readings={record.readings} showMotion={showMotion} />
    <div className="sampling-controls">
      <fieldset>
        <legend>Reading interval</legend>
        {intervals.map(value => <label key={value}>
          <input type="radio" name="interval" id={`interval-${value}`} checked={interval === value}
            onChange={() => setIntervalSeconds(value)} />
          {value} s
        </label>)}
      </fieldset>
      <fieldset>
        <legend>Record duration</legend>
        {durations.map(value => <label key={value}>
          <input type="radio" name="duration" checked={duration === value}
            onChange={() => setDuration(value)} />
          {value} s
        </label>)}
      </fieldset>
      <label>
        <input type="checkbox" checked={showMotion} onChange={event => setShowMotion(event.currentTarget.checked)} />
        Show continuous motion
      </label>
    </div>
  </Experiment>
}
