import { FourierAnalysis } from './FourierAnalysis'
import { BuoyMeasurements } from './BuoyMeasurements'
import { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'

import { BuoyTrace } from './BuoyTrace'
import { WaveSuperposition } from './WaveSuperposition'
import './style.css'
import coast from './coast.svg'

const sections = [
  { id: 'buoy-trace', title: 'How tall is this wave?', content: <BuoyTrace /> },
  { id: 'wave-superposition', title: 'What happens when waves overlap?', content: <WaveSuperposition /> },
  { id: 'buoy-measurements', title: 'Can a buoy miss a wave?', content: <BuoyMeasurements /> },
  { id: 'fourier-analysis', title: 'How can we test for a frequency?', content: <FourierAnalysis /> },
]

function Guide() {
  useLayoutEffect(() => {
    function followLink() {
      const section = sections.find(({ id }) => location.hash === '#' + id)
      if (!section) {
        window.scrollTo(0, 0)
        return
      }
      const heading = document.getElementById(section.id)!
      if (document.activeElement === heading || heading.closest("section")?.contains(document.activeElement)) return
      heading.scrollIntoView()
      heading.focus({ preventScroll: true })
    }
    followLink()
    window.addEventListener('hashchange', followLink)
    return () => window.removeEventListener('hashchange', followLink)
  }, [])

  return <main>
    <div className="masthead">
      <svg width="42" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
        {[7,14,21].map(y => <path key={y} d={`M1 ${y} q5 -6 10 0 t10 0 t10 0 t10 0`} />)}
      </svg>
      Reading waves
    </div>
    <header>
      <div>
        <h1>What frequencies are hidden in a buoy record?</h1>
        <p>When waves overlap, a buoy records their combined motion. The fast Fourier transform (FFT)
          helps us find the different rhythms in that record. Let’s start with one wave.</p>
      </div>
      <img src={coast} alt="" />
    </header>
    <nav aria-label="Contents">
      <strong>Contents</strong>
      <ol>{sections.map(({ id, title }) =>
        <li key={id}><a href={'#' + id}>{title}</a></li>
      )}</ol>
    </nav>
    <article>
      {sections.map(({ id, title, content }, index) =>
        <section key={id} aria-labelledby={id}>
          <span className="number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <h2 id={id} tabIndex={-1}>{title}</h2>
          {content}
        </section>
      )}
    </article>
  </main>
}

createRoot(document.getElementById('root')!).render(<Guide />)
