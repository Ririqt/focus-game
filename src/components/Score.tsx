import type { CSSProperties } from 'react'
import type { Points } from '../score'

// Where the eye dot and the menu leave room, away from the plant.
export function Score({ total, row }: { total: number; row: number }) {
  return (
    <div className="absolute left-4 top-4 z-20 flex h-9.5 items-center gap-2 rounded-full border border-paper/25 bg-night/60 pl-3 pr-4">
      <span className="sr-only">{`Dewdrop score: ${total}`}</span>
      <svg aria-hidden="true" viewBox="0 0 20 24" className="h-5">
        <path d="M10 1C14 8 18 11 18 15.5A8 8 0 0 1 2 15.5C2 11 6 8 10 1Z" className="fill-dew" />
        <path d="M6 15.5A4 4 0 0 0 9 19.5" className="fill-none stroke-white" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span aria-hidden="true" className="font-dial text-xl leading-none tabular-nums">
        {total}
      </span>
      {row > 1 && <span className="text-sm text-paper/80">{`${row} in a row`}</span>}
    </div>
  )
}

// Rises from the dewdrop that was just caught, and is gone before the next one can come.
export function PointsFloat({ points, quick, place }: Points & { place: CSSProperties }) {
  return (
    <div
      style={place}
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-night/80 px-3 py-1 text-center opacity-0 animate-float motion-reduce:animate-show"
    >
      <p className="font-dial text-2xl leading-none text-dew">{`+${points}`}</p>
      {quick && <p className="text-sm text-paper">Quick! x2</p>}
    </div>
  )
}
