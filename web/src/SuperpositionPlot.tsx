import { observationTime, superposition } from './superposition'
import { usePlotWidth } from './usePlotWidth'
import { period } from './wave'

const rows = [
  ['long', '8-second wave', '10 4'],
  ['short', '4-second wave', '3 4'],
  ['sum', 'Combined motion', undefined],
] as const

export function SuperpositionPlot({ delay }: { delay: number }) {
  const { svg, width } = usePlotWidth()
  const x = (time: number) => 40 + (width - 62) * time / period
  const ticks = width < 500 ? [0, 2, 4, 6, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8]
  const samples = Array.from({ length: 161 }, (_, i) => {
    const time = period * i / 160
    return { time, ...superposition(time, delay) }
  })
  const marker = superposition(observationTime, delay)
  const rowHeight = Math.min(172, 114 + width * .05)
  const bottom = 30 + 3 * rowHeight

  return <svg ref={svg} className="plot" width="100%" height={bottom + 54} role="img"
    aria-label={`Elevation in meters over 8 seconds. One long cycle, two short cycles delayed by ${delay} seconds, and their sum. Dots mark 2 seconds.`}>
    <text x="16" y="25">Elevation (m)</text>
    {ticks.map(t => <g key={t}>
      <line x1={x(t)} x2={x(t)} y1="62" y2={bottom} stroke={t === observationTime ? '#ffb15e' : '#315165'} />
      <text x={x(t)} y={bottom + 19} textAnchor="middle">{t}</text>
    </g>)}
    {rows.map(([key, label, dash], index) => {
      const top = 30 + index * rowHeight
      const y = (value: number) => top + 16 + rowHeight / 2 - value * (rowHeight - 42) / 3
      const points = samples.map(s => x(s.time) + ',' + y(s[key]).toFixed(3)).join(' ')
      return <g key={key}>
        <text x="16" y={top + 21} fontWeight="bold" stroke="#102f43" strokeWidth="5" paintOrder="stroke">{label}</text>
        {[-1, 0, 1].map(m => <g key={m}>
          <text x="31" y={y(m) + 5} textAnchor="end">{m}</text>
          <line x1={x(0)} x2={x(period)} y1={y(m)} y2={y(m)} stroke={m ? '#315165' : '#91acb9'} />
        </g>)}
        <polyline points={points} fill="none" stroke="#75e5cb" strokeDasharray={dash} strokeWidth={dash ? 3 : 4} />
        <circle cx={x(observationTime)} cy={y(marker[key])} r="6" fill="#ffab50" stroke="#fff" strokeWidth="2" />
      </g>
    })}
    <text x={x(4)} y={bottom + 43} textAnchor="middle">Time (s)</text>
  </svg>
}
