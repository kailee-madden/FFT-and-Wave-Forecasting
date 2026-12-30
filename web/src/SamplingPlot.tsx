import type { sampleRecord } from './sampling'
import { superposition } from './superposition'
import { usePlotWidth } from './usePlotWidth'

type PlotProps = Pick<ReturnType<typeof sampleRecord>, 'duration' | 'readings'> & { showMotion: boolean }

export function SamplingPlot({ duration, readings, showMotion }: PlotProps) {
  const { svg, width } = usePlotWidth()
  const span = width < 420 ? 12 : width < 780 ? 24 : duration
  const rows = duration / span
  const x = (seconds: number) => 36 + (width - 58) * seconds / span
  const y = (meters: number) => 70 - 44 * meters
  const ticks = Array.from({ length: span / 3 + 1 }, (_, i) => i * 3)

  return <svg ref={svg} className="plot" width="100%" height={64 + rows * 170} role="img"
    aria-label={`Combined elevation over ${duration} seconds. Dots show ${readings.length} readings. ${showMotion ? 'The line shows continuous motion.' : 'Continuous motion is hidden.'}`}>
    <text x="16" y="24">Elevation (m)</text>
    {Array.from({ length: rows }, (_, row) => {
      const start = row * span
      const points = showMotion && Array.from({ length: span * 16 + 1 }, (_, i) =>
        x(i / 16) + ',' + y(superposition(start + i / 16, 0).sum))
      return <g key={start} transform={`translate(0 ${32 + row * 170})`}>
        {ticks.map(t => <g key={t}>
          <line x1={x(t)} x2={x(t)} y1="4" y2="136" stroke="#315165" />
          <text x={x(t)} y="154" textAnchor="middle">{start + t}</text>
        </g>)}
        {[-1, 0, 1].map(m => <g key={m}>
          <line x1={x(0)} x2={x(span)} y1={y(m)} y2={y(m)} stroke={m ? '#315165' : '#91acb9'} />
          <text x="26" y={y(m) + 5} textAnchor="end">{m}</text>
        </g>)}
        {points && <polyline points={points.join(' ')} fill="none" stroke="#75e5cb" strokeWidth="3" />}
        {readings.filter(r => r.time >= start && r.time < start + span).map(r =>
          <circle key={r.time} cx={x(r.time - start)} cy={y(r.sum)} r="5" fill="#ffb15e" stroke="#102f43" />)}
      </g>
    })}
    <text x="50%" y={50 + rows * 170} textAnchor="middle">Time (s)</text>
  </svg>
}
