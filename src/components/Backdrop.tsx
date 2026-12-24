import { memo } from 'react'
import { random } from '../schedule'

const path = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)

// A fern frond: pairs of leaflets along a stalk that bends sideways, longest in the middle.
function frond(x: number, y: number, length: number, lean: number) {
  const pairs = 17
  let shape = ''
  for (let i = 2; i <= pairs; i++) {
    const t = i / pairs
    const [px, py] = [x + lean * t * t, y - length * t]
    const along = Math.atan2(-length, 2 * lean * t)
    const reach = length * 0.36 * Math.sin(Math.PI * (0.12 + 0.86 * t)) + 8
    for (const side of [-1, 1]) {
      const turn = along + side * (1.25 - 0.5 * t)
      const point = (forward: number, across: number): [number, number] => [
        px + reach * (forward * Math.cos(turn) - across * Math.sin(turn)),
        py + reach * (forward * Math.sin(turn) + across * Math.cos(turn)),
      ]
      const [root, up, tip, down] = path([[px, py], point(0.45, -0.17), point(1, side * -0.12), point(0.45, 0.17)])
      shape += `M${root}Q${up} ${tip}Q${down} ${root}Z`
    }
  }
  const [root, bend, end] = path([[x, y], [x, y - length / 2], [x + lean, y - length]])
  return `${shape}M${root}Q${bend} ${end}l5 3Q${bend} ${x + 9} ${y}Z`
}

// A row of firs standing in their own undergrowth.
const next = random(11)
function firs(ground: number, size: number, step: number) {
  let shape = `M-20 ${ground - size * 0.34}H1620V900H-20Z`
  for (let x = -20; x < 1640; x += step * (0.5 + next())) {
    const h = size * (0.5 + next() * 0.7)
    const w = h * 0.2
    const right: [number, number][] = [0.3, 0.55, 0.78, 1].flatMap((t, i) => [
      [x + w * t, ground - h * (1 - t)],
      [x + w * t * (i < 3 ? 0.5 : 0.2), ground - h * (1 - t) - h * 0.03],
    ])
    const left = right.toReversed().map(([px, py]): [number, number] => [2 * x - px, py])
    shape += `M${path([[x, ground - h], ...right, ...left]).join('L')}Z`
  }
  return shape
}

const HILLS = 'M0 610Q200 520 460 585T940 580Q1240 545 1600 615V900H0Z'
const FAR_TREES = firs(700, 120, 26)
const NEAR_TREES = firs(810, 200, 46)
const BACK_FERNS = frond(150, 960, 500, 150) + frond(1470, 960, 540, -130) + frond(330, 960, 300, 60) + frond(1290, 960, 320, -70)
const FRONT_FERNS = frond(20, 960, 600, 90) + frond(230, 980, 400, -170) + frond(1580, 960, 620, -100) + frond(1390, 980, 420, 160)
// None in the middle, where the plant stands.
const POSTS = [160, 587, 1013, 1440]

// The view through the glasshouse: night at 0, sunrise at 1. The drill redraws four times a
// second, so this only follows when the light has visibly changed.
export const Backdrop = memo(function Backdrop({ light }: { light: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id="night" x2="0" y2="1">
          <stop offset="0" stopColor="#081520" />
          <stop offset=".55" stopColor="#143443" />
          <stop offset=".8" stopColor="#2a5a62" />
        </linearGradient>
        <linearGradient id="dawn" x2="0" y2="1">
          <stop offset="0" stopColor="#274b68" />
          <stop offset=".4" stopColor="#8a7f98" />
          <stop offset=".62" stopColor="#ef9f8c" />
          <stop offset=".78" stopColor="#ffd2b0" />
        </linearGradient>
        <radialGradient id="sun">
          <stop offset="0" stopColor="#fff3dc" />
          <stop offset=".12" stopColor="#ffe3bf" stopOpacity=".95" />
          <stop offset=".4" stopColor="#ffc3a0" stopOpacity=".4" />
          <stop offset="1" stopColor="#ffb39a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moon">
          <stop offset="0" stopColor="#e9f6f4" />
          <stop offset=".16" stopColor="#d5ebe9" />
          <stop offset=".18" stopColor="#9fd0d2" stopOpacity=".28" />
          <stop offset="1" stopColor="#9fd0d2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mist" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc4c4" stopOpacity="0" />
          <stop offset="1" stopColor="#8fc4c4" stopOpacity=".3" />
        </linearGradient>
      </defs>

      <rect width="1600" height="900" fill="url(#night)" />
      <circle cx="1190" cy="500" r="170" fill="url(#moon)" opacity={1 - light} />
      <rect width="1600" height="900" fill="url(#dawn)" opacity={light} />
      <circle cx="560" cy="600" r="520" fill="url(#sun)" opacity={light} />

      <path d={HILLS} fill="#1d4650" />
      <path d={HILLS} fill="#c98f8f" opacity={light} />
      <rect y="560" width="1600" height="220" fill="url(#mist)" />
      <path d={FAR_TREES} fill="#12333b" />
      <path d={FAR_TREES} fill="#7d6673" opacity={light} />
      <rect y="640" width="1600" height="220" fill="url(#mist)" />
      <path d={NEAR_TREES} fill="#0c242b" />
      <path d={NEAR_TREES} fill="#3f4a56" opacity={light} />

      {/* The glasshouse: posts, a beam, and rafters that run up to the ridge. */}
      <g fill="none" stroke="#071319" strokeWidth="16">
        {POSTS.map((x) => (
          <path key={x} d={`M${x} 900V300L${800 + (x - 800) * 0.45} -60`} />
        ))}
        <path d="M-20 300H1620M-20 620H1620" strokeWidth="11" />
      </g>
      <g fill="none" stroke="#bfe3e0" strokeOpacity=".22" strokeWidth="2">
        {POSTS.map((x) => (
          <path key={x} d={`M${x + 9} 900V303L${809 + (x - 800) * 0.45} -60`} />
        ))}
        <path d="M-20 293H1620M-20 613H1620" />
      </g>

      <path d={BACK_FERNS} fill="#143a35" />
      <path d={BACK_FERNS} fill="#3d5f4c" opacity={light * 0.8} />
      <path d={FRONT_FERNS} fill="#081f1f" />
    </svg>
  )
})
