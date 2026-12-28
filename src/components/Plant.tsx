import type { ReactNode } from 'react'
import { random } from '../schedule'
import { HEALTH, plantStage, type PlantHealth, type PlantStage } from '../session'

const LEAVES: Record<PlantStage, number> = { seed: 0, sprout: 2, sapling: 5, bud: 8, bloom: 8 }
// The growth at which each leaf appears, small. From there it unfolds.
const BORN = [0.1, 0.13, 0.35, 0.39, 0.44, 0.65, 0.7, 0.75]
const DOME = 'M28 197V104a72 76 0 0 1 144 0v93a72 7 0 0 1-144 0Z'
const PETAL = 'M0 0C-10-7-11-22 0-29C11-22 10-7 0 0Z'
// Leaf, leaf shade, stalk and petal colours, from fresh to dried out.
const COLOURS: Record<PlantHealth, { leaf: string[]; shade: string; stalk: string[]; petal: string[] }> = {
  healthy: { leaf: ['#2f8a52', '#8fd873'], shade: '#1d6b45', stalk: ['#8ccf6d', '#2f7a49'], petal: ['#ffd9e1', '#f5839f', '#b8315c'] },
  thirsty: { leaf: ['#7d9440', '#d3d066'], shade: '#5f7431', stalk: ['#b9c463', '#6f8038'], petal: ['#f7dcd6', '#dd909a', '#9c4a5c'] },
  wilting: { leaf: ['#9a7a30', '#d9b352'], shade: '#7a5a24', stalk: ['#bd9d50', '#7b6230'], petal: ['#e6cdb8', '#bd8576', '#7d4a48'] },
  dead: { leaf: ['#54402f', '#8a6c50'], shade: '#3d2d21', stalk: ['#80654c', '#46352a'], petal: ['#927a68', '#6b5344', '#433229'] },
}
const between = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)))

interface PlantProps {
  growth: number
  seed: number
  health?: PlantHealth
  dim?: boolean
  noBloom?: boolean
}

const Layer = ({ className = '', children }: { className?: string; children: ReactNode }) => (
  <svg viewBox="0 0 200 220" className={`absolute inset-0 size-full overflow-visible ${className}`}>
    {children}
  </svg>
)

// Fills whatever box it is given. Dewdrops are placed over the same box.
export function Plant({ growth, seed, health = 'healthy', dim, noBloom }: PlantProps) {
  const grown = plantStage(growth)
  const stage = grown === 'bloom' && noBloom ? 'bud' : grown
  const next = random(seed)
  const upright = next() * 22 - 11
  // Without water the stem leans over, the leaves hang and the flower nods.
  const dry = HEALTH.indexOf(health)
  const side = upright < 0 ? -1 : 1
  const lean = upright + side * dry * 6 * Math.min(1, growth * 2)
  const height = (16 + growth * 90) * (1 - dry * 0.05)
  const nod = lean + side * dry * 32
  const colours = COLOURS[health]
  const top = { x: 100 + lean, y: 186 - height }
  const bend = { x: 100 - lean, y: 186 - height / 2 }

  // A point on the stem: a quadratic curve from the soil to the top.
  const stem = (t: number) => ({
    x: 100 - 2 * (1 - t) * t * lean + t * t * lean,
    y: 186 - t * height,
  })

  const leaves = Array.from({ length: LEAVES[stage] }, (_, i) => {
    const way = i % 2 ? 1 : -1
    const { x, y } = stem(0.16 + i * 0.095)
    const angle = 4 + next() * 30 - dry * 27
    const size = (1.12 - i * 0.07) * (0.3 + 0.7 * between(growth, BORN[i], BORN[i] + 0.3))
    return (
      <g
        key={i}
        data-part="leaf"
        transform={`translate(${x} ${y}) scale(${way * size} ${size}) rotate(${-angle})`}
      >
        <path d="M0 0C6-12 22-15 36-4C24 6 9 8 0 0Z" fill="url(#leaf)" />
        <path d="M0 0C12-4 24-5 36-4C24 6 9 8 0 0Z" fill={colours.shade} fillOpacity=".55" />
        <path
          d="M0 0C12-4 24-5 36-4M9-3L14-9M17-4.5L23-9.5M12-3L17 3M20-4.5L25 0"
          fill="none"
          stroke="#c8f0a8"
          strokeOpacity=".5"
          strokeWidth=".8"
        />
      </g>
    )
  })
  const turn = next() * 45
  const swell = 0.45 + 0.55 * between(growth, 0.65, 0.95)

  return (
    <div role="img" aria-label={`Plant: ${stage}${dry ? `, ${health}` : ''}${dim ? ', dimmed' : ''}`} className="relative size-full">
      <Layer>
        <defs>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#f3ffd9" stopOpacity=".85" />
            <stop offset=".45" stopColor="#c9f2a4" stopOpacity=".32" />
            <stop offset="1" stopColor="#a9e08c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="shade">
            <stop offset="0" stopColor="#0d0705" stopOpacity=".75" />
            <stop offset=".7" stopColor="#0d0705" stopOpacity=".45" />
            <stop offset="1" stopColor="#0d0705" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="stand">
            <stop offset="0" stopColor="#3b2318" />
            <stop offset=".3" stopColor="#a8714e" />
            <stop offset=".55" stopColor="#7c4f36" />
            <stop offset="1" stopColor="#2e1a12" />
          </linearGradient>
          <linearGradient id="soil" x2="0" y2="1">
            <stop offset="0" stopColor="#5a3c2a" />
            <stop offset="1" stopColor="#24150e" />
          </linearGradient>
          <linearGradient id="moss" x2="0" y2="1">
            <stop offset="0" stopColor="#7fae58" />
            <stop offset="1" stopColor="#2c5433" />
          </linearGradient>
          <linearGradient id="leaf" x2="1" y2=".3">
            <stop offset="0" stopColor={colours.leaf[0]} />
            <stop offset="1" stopColor={colours.leaf[1]} />
          </linearGradient>
          <linearGradient id="stalk">
            <stop offset="0" stopColor={colours.stalk[0]} />
            <stop offset="1" stopColor={colours.stalk[1]} />
          </linearGradient>
          <linearGradient id="petal" x2="0" y2="1">
            <stop offset="0" stopColor={colours.petal[0]} />
            <stop offset=".6" stopColor={colours.petal[1]} />
            <stop offset="1" stopColor={colours.petal[2]} />
          </linearGradient>
          <linearGradient id="glass">
            <stop offset="0" stopColor="#e4fbff" stopOpacity=".34" />
            <stop offset=".14" stopColor="#d9f6fb" stopOpacity=".08" />
            <stop offset=".8" stopColor="#d9f6fb" stopOpacity=".03" />
            <stop offset="1" stopColor="#e4fbff" stopOpacity=".24" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="211" rx="112" ry="9" fill="url(#shade)" />
        <path d="M14 198v6a86 9 0 0 0 172 0v-6Z" fill="url(#stand)" />
        <ellipse cx="100" cy="198" rx="86" ry="9" fill="#8a5b40" />
        <ellipse cx="100" cy="197" rx="75" ry="7.5" fill="#2a1810" />
        <ellipse
          cx="100"
          cy="130"
          rx="86"
          ry="86"
          fill="url(#glow)"
          opacity={dim ? 0 : (0.25 + 0.75 * growth) * (1 - dry / 3)}
          className="motion-safe:transition-opacity motion-safe:duration-1000"
        />
        <path d="M36 197C48 184 78 181 100 182S152 184 164 197A66 6 0 0 1 36 197Z" fill="url(#soil)" />
        <path d="M37 197C41 187 56 184 66 187C74 183 84 187 85 194C70 199 50 200 37 197Z" fill="url(#moss)" />
        <path d="M163 197C160 188 148 186 140 189C132 187 126 191 124 196C136 200 152 200 163 197Z" fill="url(#moss)" />
        <ellipse cx="116" cy="197" rx="7" ry="4" fill="#8d9a98" />
        <ellipse cx="114" cy="195.5" rx="4" ry="1.5" fill="#c3cecb" />
        <ellipse cx="92" cy="199" rx="4.5" ry="2.5" fill="#6d7a79" />
      </Layer>

      <Layer
        className={`origin-[50%_85%] motion-safe:animate-sway motion-safe:transition-[filter] motion-safe:duration-1000 ${dim ? 'brightness-50 saturate-50' : ''}`}
      >
        {stage === 'seed' ? (
          <g data-part="seed" transform={`translate(${100 + lean / 2} 181) rotate(${lean})`}>
            <path d="M-9 1C-8-7 6-9 9-1C8 6-6 7-9 1Z" fill={health === 'dead' ? '#5a4332' : '#c98a4b'} />
            <path d="M-6-1C-3-5 3-6 6-3" fill="none" stroke={health === 'dead' ? '#80654c' : '#f3cf9a'} strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ) : (
          <>
            <path
              data-part="stem"
              d={`M97 188Q${bend.x - 2} ${bend.y} ${top.x - 1} ${top.y}h2Q${bend.x + 2} ${bend.y} 103 188Z`}
              fill="url(#stalk)"
            />
            {leaves}
          </>
        )}
        {stage === 'bud' && (
          <g data-part="bud" transform={`translate(${top.x} ${top.y + 2}) rotate(${nod}) scale(${swell})`}>
            <path d="M0 0C-12-5-11-21 0-31C11-21 12-5 0 0Z" fill="url(#petal)" />
            <path d="M0-2C-3-12-2-22 0-31C5-22 6-10 0-2Z" fill={colours.petal[2]} fillOpacity=".5" />
            <path d="M0 2C-13-1-13-12-9-18C-6-12-3-9 0-6C3-9 6-12 9-18C13-12 13-1 0 2Z" fill={colours.stalk[1]} />
          </g>
        )}
        {stage === 'bloom' && (
          <g transform={`translate(${top.x} ${top.y}) scale(.92 .84)`}>
            <g className="motion-safe:animate-open">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <path key={i} data-part="petal" d={PETAL} transform={`rotate(${turn + i * 45})`} fill="url(#petal)" />
              ))}
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <path key={i} d={PETAL} transform={`rotate(${turn + 20 + i * 60}) scale(.62)`} fill="#ffc4d1" stroke="#e86a8b" strokeWidth=".8" />
              ))}
              <circle r="6" fill="#fff1c9" />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <circle key={i} cx="4.5" r="1.2" transform={`rotate(${i * 60})`} fill="#d98b2b" />
              ))}
            </g>
          </g>
        )}
      </Layer>

      <Layer>
        <path d={DOME} fill="url(#glass)" stroke="#dff7fa" strokeOpacity=".5" strokeWidth="1.5" />
        <path d="M39 178V106C39 82 50 63 66 52" fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M49 150V110C49 96 53 86 59 78" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M162 172V108C162 96 159 86 154 77" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" strokeLinecap="round" />
        <path d="M95 28C97 24 97 23 95 20H105C103 23 103 24 105 28Z" fill="#a9c9cd" fillOpacity=".7" />
        <circle cx="100" cy="14" r="8" fill="#b9dbe0" fillOpacity=".55" stroke="#e9fbfd" strokeOpacity=".7" />
        <circle cx="97" cy="11" r="2.5" fill="#fff" fillOpacity=".9" />
      </Layer>
    </div>
  )
}
