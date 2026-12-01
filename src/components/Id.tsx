import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function getPath(from: DOMRect, to: DOMRect) {
  const fromX = from.left + from.width / 2
  const toX = to.left + to.width / 2

  // prefer top
  const tolerance = 20
  const endTop = to.bottom > from.top - tolerance
  const y2 = endTop ? to.top : to.bottom
  const endDir = endTop ? -1 : 1
  
  let startDir: number
  if (endTop) startDir = from.bottom <= y2 ? 1 : -1
  else startDir = from.top >= y2 ? -1 : 1

  const y1 = startDir === 1 ? from.bottom : from.top
  const bend = Math.max(150, Math.abs(y2 - y1) / 2)

  return `M ${fromX} ${y1} C ${fromX} ${y1 + startDir * bend}, ${toX} ${y2 + endDir * bend}, ${toX} ${y2}`
}

export default function Id({ id, text }: { id: string; text?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const [hovered, setHovered] = useState(false)

  useLayoutEffect(() => {
    if (!hovered) return
    let frame = 0

    const update = () => {
      const svg = svgRef.current
      const source = ref.current
      const target = document.getElementById(id)
      if (source && target && svg) {
        const origin = svg.getBoundingClientRect()
        const toLocal = (r: DOMRect) => new DOMRect(r.x - origin.x, r.y - origin.y, r.width, r.height)

        pathRef.current?.setAttribute('d',
          getPath(toLocal(source.getBoundingClientRect()), toLocal(target.getBoundingClientRect())),
        )
      } else {
        pathRef.current?.removeAttribute('d')
      }
      frame = requestAnimationFrame(update)
    }
    update()

    return () => cancelAnimationFrame(frame)
  }, [hovered, id])

  return (
    <>
      <span
        ref={ref}
        className='font-[Afacad] bg-gray-500/10 rounded-sm cursor-pointer'
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onClick={() =>
          document.getElementById(id)?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'center'
          })
        }
      > {text ?? id} </span>

      {hovered &&
        createPortal(
          <svg
            ref={svgRef}
            className='absolute top-0 left-0 w-px h-px overflow-visible pointer-events-none z-50'
          >
            <path ref={pathRef} fill='none' stroke='gray' strokeWidth='5' />
          </svg>,
          document.body,
        )}
    </>
  )
}