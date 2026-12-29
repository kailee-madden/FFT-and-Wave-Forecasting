import type { ReactNode } from 'react'

interface ExperimentProps {
  prediction: string
  source: string
  caption: string
  children: ReactNode
  result: ReactNode
  mathSummary?: string
  math: ReactNode
}

export function Experiment({ prediction, source, caption, children, result, mathSummary = 'Explore the math', math }: ExperimentProps) {
  return <figure>
    <figcaption>
      <p>{prediction}</p>
      <div className="caption"><strong>{source}</strong> {caption}</div>
    </figcaption>
    {children}
    {result}
    <details>
      <summary>{mathSummary}</summary>
      {math}
    </details>
  </figure>
}
