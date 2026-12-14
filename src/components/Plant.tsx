import { plantStage, type PlantStage } from '../session'

const LEAVES: Record<PlantStage, number> = { seed: 0, sprout: 2, sapling: 4, bud: 6, bloom: 6 }

// A small seeded generator (mulberry32), so one session always draws the same plant.
function random(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function Plant({ growth, seed }: { growth: number; seed: number }) {
  const stage = plantStage(growth)
  const next = random(seed)
  const lean = next() * 28 - 14
  const height = 20 + growth * 90
  const top = { x: 100 + lean, y: 188 - height }

  // A point on the stem: a quadratic curve from the soil to the top.
  const stem = (t: number) => ({
    x: 100 - 2 * (1 - t) * t * lean + t * t * lean,
    y: 188 - t * height,
  })

  const leaves = Array.from({ length: LEAVES[stage] }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const { x, y } = stem(0.2 + i * 0.12)
    const angle = side * (20 + next() * 25)
    return (
      <ellipse
        key={i}
        cx={x + side * 11}
        cy={y}
        rx={12}
        ry={5}
        transform={`rotate(${-angle} ${x} ${y})`}
        className="fill-emerald-500"
      />
    )
  })
  const turn = next() * 60

  return (
    <svg viewBox="0 0 200 220" role="img" aria-label={`Plant: ${stage}`} className="h-52 w-48">
      <circle cx={100} cy={22} r={7} className="fill-slate-600" />
      <path
        d="M28 196V106a72 77 0 0 1 144 0v90"
        className="fill-sky-200/5 stroke-slate-600"
        strokeWidth={2}
      />
      <rect x={18} y={196} width={164} height={12} rx={6} className="fill-slate-700" />
      <ellipse cx={100} cy={192} rx={46} ry={7} className="fill-amber-950" />

      {stage === 'seed' ? (
        <ellipse cx={100 + lean / 2} cy={186} rx={7} ry={5} className="fill-amber-600" />
      ) : (
        <>
          <path
            d={`M100 188Q${100 - lean} ${188 - height / 2} ${top.x} ${top.y}`}
            className="fill-none stroke-emerald-600"
            strokeWidth={4}
            strokeLinecap="round"
          />
          {leaves}
        </>
      )}

      {stage === 'bud' && (
        <ellipse cx={top.x} cy={top.y - 6} rx={8} ry={12} className="fill-rose-400" />
      )}
      {stage === 'bloom' && (
        <g transform={`translate(${top.x} ${top.y}) rotate(${turn})`}>
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              cx={13}
              cy={0}
              rx={13}
              ry={7}
              transform={`rotate(${angle})`}
              className="fill-rose-300"
            />
          ))}
          <circle r={7} className="fill-amber-300" />
        </g>
      )}
    </svg>
  )
}
