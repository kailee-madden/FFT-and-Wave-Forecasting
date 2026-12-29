import { useLayoutEffect, useRef, useState } from 'react'

export function usePlotWidth() {
  const svg = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(320)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [])

  return { svg, width }
}
