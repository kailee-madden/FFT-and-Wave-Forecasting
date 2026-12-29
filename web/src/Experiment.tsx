import type { ReactNode } from 'react'

interface ExperimentProps {
  prediction: string
  source: string
  caption: string
  children: ReactNode
  result: ReactNode
  math: ReactNode
}

export function Experiment({ prediction, source, caption, children, result, math }: ExperimentProps) {
  return <figure>
    <figcaption>
      <p>{prediction}</p>
      <div className="caption"><strong>{source}</strong> {caption}</div>
    </figcaption>
    {children}
    {result}
    <details>
      <summary>Explore the math</summary>
      {math}
    </details>
  </figure>
}
