import { usePlotWidth } from './usePlotWidth'
import type { compare, spectrum } from './fourier'

type Comparison = ReturnType<typeof compare> & { samples: number[] }

export function MatchPlot({ samples, test, products, total }: Comparison) {
  const { svg, width } = usePlotWidth()
  const x = (n: number) => 24 + n * (width - 48) / samples.length
  const curve = Array.from({ length: 385 }, (_, i) =>
    x(i / 16) + ',' + (90 - 35 * test(i / 16))).join(' ')

  return <svg ref={svg} className="plot" width="100%" height="302" role="img"
    aria-label={`Fixed buoy readings and a line we draw to test a guessed rhythm. Their products ${Math.abs(total) < 1e-10 ? 'cancel' : 'add up to ' + total.toFixed(2) + ' meters'}.`}>
    <g aria-hidden="true">
      <circle cx="20" cy="22" r="4" fill="#75e5cb" />
      <text x="31" y="27">Buoy (m)</text>
      <line x1="127" x2="147" y1="22" y2="22" stroke="#ffab50" strokeWidth="3" />
      <text x="154" y="27">Your guess</text>
      <text x="16" y="179">Reading × guess (m)</text>
      {[90, 235].map(y => <line key={y} x1={x(0)} x2={x(24)} y1={y} y2={y} stroke="#91acb9" />)}
      {[0, 6, 12, 18, 24].map(n => <g key={n}>
        <line x1={x(n)} x2={x(n)} y1="39" y2="140" stroke={n === 6 ? '#faf9f3' : '#315165'} strokeDasharray={n === 6 ? '4 4' : undefined} />
        {n === 6 && <line x1={x(n)} x2={x(n)} y1="190" y2="273" stroke="#faf9f3" strokeDasharray="4 4" />}
        <text x={x(n)} y="292" textAnchor="middle">{n} s</text>
      </g>)}
      <polyline points={curve} fill="none" stroke="#ffab50" strokeWidth="2.5" />
      {samples.map((value, n) => <g key={n}>
        <circle cx={x(n)} cy={90 - 35 * value} r="4" fill="#75e5cb" stroke="#102f43" />
        <line x1={x(n)} x2={x(n)} y1="235" y2={235 - 31 * products[n]}
          stroke={products[n] >= 0 ? '#75e5cb' : '#ffab50'} strokeWidth={Math.min(15, (width - 48) / 36)} />
      </g>)}
    </g>
  </svg>
}

type SpectrumProps = {
  bins: ReturnType<typeof spectrum>['bins']
  selected: number
  tested: Set<number>
  onSelect: (index: number) => void
}

export function SpectrumPlot({ bins, selected, tested, onSelect }: SpectrumProps) {
  const { svg, width } = usePlotWidth()
  const last = bins.length - 1
  // Match the frequency slider's track insets.
  const x = (k: number) => 42 + (width - 68) * k / last
  const y = (amplitude: number) => 170 - 112 * amplitude

  return <svg ref={svg} className="plot spectrum" width="100%" height="235"
    onClick={event => {
      const offset = event.clientX - event.currentTarget.getBoundingClientRect().left
      onSelect(Math.max(0, Math.min(last, Math.round((offset - x(0)) / (x(1) - x(0))))))
    }} role="img"
    aria-label={`Amplitude spectrum. Ring at ${bins[selected].frequency.toFixed(3)} hertz and ${bins[selected].amplitude.toFixed(2)} meters. ${tested.size} of ${bins.length} frequencies shown.`}>
    <g aria-hidden="true">
      <text x="16" y="26">Amplitude (m)</text>
      {[0, 0.5, 1].map(a => <g key={a}>
        <text x="31" y={y(a) + 5} textAnchor="end">{a}</text>
        <line x1={x(0)} x2={x(12)} y1={y(a)} y2={y(a)} stroke={a ? '#315165' : '#91acb9'} />
      </g>)}
      {[0, 3, 6, 9, 12].map(k => <text key={k} x={x(k)} y="196" textAnchor="middle">
        {bins[k].frequency}
      </text>)}
      <text x={x(6)} y="222" textAnchor="middle">Frequency (Hz)</text>
      <line x1={x(selected)} x2={x(selected)} y1="40" y2={y(0)} stroke="#ffab50" strokeDasharray="3 5" />
      {bins.map(({ amplitude, frequency }, k) => {
        if (!tested.has(k)) return <line key={k} x1={x(k)} x2={x(k)} y1="170" y2="176" stroke="#91acb9" />
        const peak = amplitude > 1e-10
        return <g key={k}>
          <line x1={x(k)} x2={x(k)} y1={y(0)} y2={y(amplitude)} stroke="#75e5cb" strokeWidth="5" />
          <circle cx={x(k)} cy={y(amplitude)} r="5" fill="#75e5cb" />
          {peak && <text x={x(k)} y={y(amplitude) - 15} stroke="#102f43" strokeWidth="4" paintOrder="stroke" textAnchor="middle">{1 / frequency} s</text>}
        </g>
      })}
      <circle cx={x(selected)} cy={y(bins[selected].amplitude)} r="9" stroke="#ffab50" strokeWidth="3" fill="none" />
    </g>
  </svg>
}
