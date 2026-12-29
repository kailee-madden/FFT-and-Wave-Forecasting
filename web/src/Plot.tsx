import { useLayoutEffect, useRef, useState } from 'react'
import { elevation, period } from './wave'

export const plotInsets = { left: 44, right: 26 }

export function Plot({ time, meters }: { time: number, meters: number }) {
  const svg = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(320)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [])

  const height = Math.max(270, Math.min(width * .44, 390))
  const mean = (height - 18) / 2
  const x = (t: number) => plotInsets.left + (width - plotInsets.left - plotInsets.right) * t / period
  const y = (m: number) => mean - m * (mean - 54)
  const ticks = width < 500 ? [0, 2, 4, 6, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8]
  const points = Array.from({length: 161}, (_, i) => {
    const t = period * i / 160
    return `${x(t)},${y(elevation(t))}`
  })

  return <svg ref={svg} width="100%" height={height} className="plot" role="img"
    aria-label="Illustrative elevation in meters versus time in seconds. The buoy rises from zero to a crest, falls through the mean to a trough, then returns to zero.">
    <text x="16" y="28">Elevation (m)</text>
    {ticks.map(t => <g key={t}>
      <line x1={x(t)} x2={x(t)} y1={y(1)} y2={y(-1)} stroke="#315165" />
      <text x={x(t)} y={height - 35} textAnchor="middle">{t}</text>
    </g>)}
    {[-1, 0, 1].map(m => <g key={m}>
      <text x="32" y={y(m) + 5} textAnchor="end">{m}</text>
      <line x1={x(0)} x2={x(period)} y1={y(m)} y2={y(m)}
        stroke={m ? '#315165' : '#c2d7df'} strokeDasharray={m ? undefined : '6 5'} />
    </g>)}
    <text x={x(4)} y={height - 10} textAnchor="middle">Time (s)</text>
    <polyline fill="none" points={points.join(' ')} stroke="#75e5cb" strokeWidth="4" />
    <line x1={x(time)} x2={x(time)} y1={y(1)-10} y2={y(-1)+10} stroke="#ffb15e" />
    <text x={x(1)} y={mean + 21} stroke="#102f43" strokeWidth="4" paintOrder="stroke">Mean</text>
    <g stroke="#102f43" strokeWidth="4" paintOrder="stroke">
      <text x={x(2) + 15} y={y(1) - 10}>Crest</text>
      <text x={x(6) - 14} y={y(-1) + 8} textAnchor="end">Trough</text>
    </g>
    <circle cx={x(time)} cy={y(meters)} r="8" fill="#ffab50" stroke="#fff" strokeWidth="2" />
  </svg>
}
