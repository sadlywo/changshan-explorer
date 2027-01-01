import { Batch } from '../world/batch'
import { rail, type LocalBox, type P } from './landmarkShapes'
import { Sheets, materialSet } from './expoSkin'

type Wing = { angle: number; length: number; half: number; crest: number; shape: number }
const leaves: Wing[] = [
  { angle: -1.19, length: 76, half: 18.7, crest: 25.5, shape: 0 },
  { angle: 1.23, length: 68, half: 17.2, crest: 21.7, shape: 1 },
  { angle: -2.11, length: 66, half: 16.2, crest: 22.8, shape: 2 },
  { angle: Math.PI, length: 61, half: 14.4, crest: 21.1, shape: 3 },
  { angle: 2.16, length: 70, half: 16.8, crest: 25.3, shape: 4 },
]
const pearl = '#f8faf8',
  silver = '#b1b9bc',
  warm = '#bb9e78',
  dark = '#2a383e'
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}
const cz = 1.5
const base = 5.2
const root = 14
const groundStart = 0.115,
  groundEnd = 0.917
export const expoWings = leaves

function chart(q: Wing) {
  const c = Math.cos(q.angle),
    s = Math.sin(q.angle)
  const radius = (t: number) => root + (q.length - root) * t
  const width = (t: number) => 5.4 + (q.half - 5.4) * ease(t * 1.32) + 0.7 * Math.sin(t * Math.PI * 2)
  const pos = (t: number, u: number, y: number): P => {
    const d = radius(t)
    return [d * s + u * c, y, cz + d * c - u * s]
  }
  const height = (t: number, u: number) => {
    const top = q.crest - 6.72
    const rise = q.shape === 0 ? ease(t * 1.34 - 0.08) : q.shape === 1 ? ease(t * 1.67) : ease(t * 1.09)
    const gain = q.shape === 1 ? 3 * ease((t - 0.58) / 0.42) : 0
    return (
      6.72 + top * rise - gain + Math.sin(t * Math.PI) * (0.72 - 0.052 * u) + (0.68 * t * u) / q.half
    )
  }
  const widthAtGrade = (t: number) => width(t) - 2.24
  return { radius, pos, width, height, widthAtGrade, c, s }
}

// Door assemblies use the tangent of the actual facade, so the entrance
// glass stays in front of the irregular ribbon at eye level.
export function entryAxes(side: number) {
  const q = leaves[side === -1 ? 0 : 1],
    { pos, widthAtGrade } = chart(q)
  const at = (t: number) => pos(t, -side * widthAtGrade(t), 0)
  const t = 0.299
  const [x, , z] = at(t),
    [u, , v] = at(t + side * 0.003)
  const a = -Math.atan2(v - z, u - x)
  return { x: x + 0.203 * Math.sin(a), z: z + 0.203 * Math.cos(a), a }
}

type RotatedBox = [...LocalBox, number]

// Split the ground plan along its radial axis. The same width function drives
// the glazing and the clearance profile, including the central rear passage.
function footprint(q: Wing, side: number, boxes: RotatedBox[]) {
  const { pos, widthAtGrade, radius } = chart(q)
  const pieces = 16
  for (let i = 0; i < pieces; i++) {
    const a = mix(groundStart, groundEnd, i / pieces),
      b = mix(groundStart, groundEnd, (i + 1) / pieces)
    const t = 0.5 * (a + b)
    const halfWidth = widthAtGrade(t)
    const inner = 3.15
    const w = side === 0 ? halfWidth * 2 : halfWidth - inner
    const [x, , z] = pos(t, (side * (inner + halfWidth)) / 2, 0)
    boxes.push([x, z, w, radius(b) - radius(a) + 0.016, base, q.angle])
  }
}

const supports: P[] = []
for (let i = 0; i < 18; i++) {
  const a = ((i + 0.5) * Math.PI) / 9
  if (Math.abs(Math.cos(a)) > 0.06) supports.push([13.2 * Math.sin(a), 0, cz + 13.2 * Math.cos(a)])
}
export function expoBoxes() {
  const blocks: LocalBox[] = [],
    rotated: RotatedBox[] = []
  for (const q of leaves) for (const side of q.shape === 3 ? [-1, 1] : [0]) footprint(q, side, rotated)
  for (const side of [-1, 1]) {
    const { x, z, a } = entryAxes(side)
    rotated.push([x, z, 8.67, 1.082, 4.5, a])
  }
  for (const [x, , z] of supports) blocks.push([x, z, 0.53, 0.53, base])
  return { blocks, rotated }
}

type Surfaces = { metal: Sheets; windows: Sheets; turf: Sheets; strip: Sheets }

function leaf(b: Batch, q: Wing, { metal, windows, turf, strip }: Surfaces) {
  const { pos, width, height, widthAtGrade } = chart(q)
  const prominent = q.shape < 2
  const count = prominent ? 36 : 24
  const floorTop = base + 0.62
  const deck = (t: number, u: number, dh = 0) => pos(t, u, height(t, u) + dh)
  const baseAt = (t: number, u: number, dh = 0) => pos(t, u, base + dh)
  const grid = (
    g: Sheets,
    n: number,
    m: number,
    sample: (x: number, y: number) => P,
    clr: string,
    repeat = 1,
    repV = 1,
  ) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = i / n,
          h = j / m,
          A = (i + 1) / n,
          H = (j + 1) / m
        g.quad(
          sample(a, h),
          sample(A, h),
          sample(A, H),
          sample(a, H),
          clr,
          a * repeat,
          h * repV,
          A * repeat,
          H * repV,
        )
      }
  }
  // Tapered structural deck and a living roof swept through different ridgelines.
  grid(metal, count, 1, (t, k) => baseAt(t, width(t) * (k * 2 - 1)), '#a9a396')
  grid(metal, count, 1, (t, k) => baseAt(t, width(t) * (k * 2 - 1), 0.62), '#4e5a59')
  grid(
    turf,
    count,
    4,
    (t, k) => deck(t, width(t) * (k * 2 - 1)),
    q.shape === 2 ? '#d0dfa8' : '#fffadc',
    4,
    3,
  )
  for (const band of [0.333, 0.736, 0.971])
    grid(
      metal,
      1,
      2,
      (j, u) => {
        const t = band + j * 0.011
        return deck(t, (u * 2 - 1) * (width(t) - 0.35), 0.066)
      },
      '#d1cbaf',
    )
  // Flush mechanical terrace on each outer end. The large front wing carries a
  // raised stage house with a gently climbing roof.
  const walk = q.shape === 1 ? 0.44 : q.shape === 4 ? 0.71 : 0.81
  const end = q.shape === 1 ? 0.877 : q.shape === 4 ? 0.996 : 0.952
  grid(
    metal,
    15,
    1,
    (t, k) => deck(mix(walk, end, t), mix(-0.68, 0.68, k) * q.half, 0.086),
    q.shape === 1 ? '#d6c39f' : '#cdc9bb',
  )
  for (let j = 1; j < 4; j++)
    grid(
      metal,
      12,
      1,
      (t, k) => deck(mix(walk, end, t), ((j - 2) * 0.344 + 0.006 * k) * q.half, 0.104),
      '#948e79',
    )
  for (let j = 0; j < 3; j++) {
    const t = end - 0.024,
      u = (j - 1) * 2.4,
      h = height(t, u)
    const [x, , z] = pos(t, u, h)
    b.box(x, h + 0.46, z, 1.87, 0.79, 1.94, silver, 0, q.angle)
    b.pole(x, h + 0.902, z, 1.26, 0.11, dark)
    b.pole(x, h + 0.965, z, 0.37, 0.077, silver)
  }
  if (q.shape === 0) {
    const from = 0.133,
      to = 0.335,
      h = 12.98
    for (const e of [-1, 1]) {
      grid(
        metal,
        14,
        1,
        (t, k) => {
          const step = mix(from, to, t),
            u = e * 6.03
          return pos(step, u, mix(height(step, u) - 0.31, h, k))
        },
        '#f4f4ef',
      )
      grid(
        metal,
        1,
        1,
        (t, k) => {
          const step = e === 1 ? from : to,
            u = mix(-6.03, 6.03, t)
          return pos(step, u, mix(height(step, u) - 0.11, h, k))
        },
        '#e6e7e3',
      )
      grid(metal, 1, 1, (t, k) => pos(mix(from, to, t), e * (6.03 - k * 0.27), h), '#f7f7f6')
    }
    grid(metal, 1, 1, (t, k) => pos(mix(from, to, t), mix(-6, 6, k), h - 0.23), '#c5bcb0')
  }
  for (const edge of [-1, 1]) {
    const exposed = prominent && edge === (q.shape === 0 ? 1 : -1)
    const rim = (t: number, offset = 0) => edge * (width(t) - offset)
    const ribbon = (g: Sheets, offset: number, low: number, high: number, tone: string, top = true) => {
      const path = (t: number, dh: number) => {
        const u = rim(t, offset)
        return pos(t, u, (top ? height(t, u) : base) + dh)
      }
      grid(g, count, 1, (t, k) => path(t, mix(low, high, k)), tone)
    }
    ribbon(metal, 0, -0.61, 0.52, pearl)
    ribbon(metal, 0.28, -0.16, 0.52, silver)
    grid(metal, count, 1, (t, k) => deck(t, rim(t, k * 0.28), 0.52), pearl)
    grid(metal, count, 1, (t, k) => deck(t, rim(t, k * 1.45), -0.604), '#e5e4db')
    ribbon(strip, 0.051, -0.71, -0.61, pearl)
    ribbon(metal, 0.004, 0, 0.62, pearl, false)
    ribbon(strip, 0.008, 0.068, 0.129, pearl, false)
    const depth = (t: number) => Math.min(2.42, (height(t, 0) - floorTop - 0.57) * 0.56)
    // Golden upper liners are narrow at the central ring and tall out at the tips.
    const lines = exposed ? 8 : 1
    for (let j = 0; j < lines; j++)
      grid(
        metal,
        count,
        1,
        (t, k) => {
          const u = rim(t, 0.11 + 0.115 * Math.sin((Math.PI * j) / 7))
          return deck(t, u, -0.598 - (depth(t) * (j + k)) / lines)
        },
        j % 2 ? '#b89e82' : '#c3a789',
      )
    for (let j = 1; j < lines; j++)
      grid(
        metal,
        count,
        1,
        (t, k) => {
          const u = rim(t, 0.098 + 0.115 * Math.sin((Math.PI * j) / 7))
          return deck(t, u, -0.607 - (depth(t) * (j + k * 0.075)) / lines)
        },
        '#74624e',
      )
    grid(metal, count, 1, (t, k) => deck(t, rim(t, 0.16 + k * 1.29), -0.64 - depth(t)), '#685743')
    grid(strip, count, 1, (t, k) => deck(t, rim(t, 0.15), -0.593 - depth(t) - 0.067 * k), pearl)
    const back = q.shape >= 2 && (edge === -1 || q.shape === 3)
    grid(
      windows,
      count,
      1,
      (t, k) => {
        const u = rim(t, 1.23)
        return pos(t, u, mix(floorTop - 0.025, height(t, u) - 0.52, k))
      },
      back ? '#aabaaf' : '#d8f5fa',
      3.5,
    )
    for (let j = 0; j < count; j++) {
      const t = j / count,
        t2 = (j + 1) / count
      const u = rim(t, 1.05),
        h = height(t, u)
      const last = back && j > count * 0.5
      if (last) {
        grid(
          metal,
          1,
          1,
          (v, k) => {
            const offset = mix(t, t2, v) + k * 0.024
            const u = rim(offset, 0.37)
            return pos(offset, u, mix(floorTop - 0.007, height(offset, u) - 0.55, k))
          },
          j % 6 === 0 ? '#677b83' : j % 4 === 0 ? '#bdc4c3' : '#e4e6e5',
        )
      } else if (h > 7.03) {
        rail(
          b,
          pos(t, u, floorTop),
          pos(t, u, h - 0.58),
          exposed && j % 5 === 0 ? 0.26 : 0.098,
          j % 5 === 0 ? '#a0b5b7' : '#74868c',
          0.21,
        )
        if (exposed && j > 13 && j < 26 && j % 3 !== 0)
          for (let k = 1; k < 4; k++) {
            const m = t + (k * 0.25) / count
            rail(
              b,
              pos(m, rim(m, 0.91), floorTop),
              pos(m, rim(m, 0.91), height(m, 0) - 2.5),
              0.071,
              '#a6b9b9',
              0.116,
            )
          }
      }
      for (let story = 1; story <= 4; story++) {
        const y = floorTop + 4.02 * story
        if (Math.min(h, height(t2, 0)) < y + 0.97) continue
        grid(
          metal,
          1,
          1,
          (v, k) => {
            const tt = mix(t, t2, v)
            return pos(tt, rim(tt, 1.13), y + k * 0.38)
          },
          '#4e686f',
        )
        grid(
          metal,
          1,
          1,
          (v, k) => {
            const tt = mix(t, t2, v)
            return pos(tt, rim(tt, 0.98), y + 0.31 + k * 0.078)
          },
          '#8fa9ae',
        )
      }
    }
    // Splayed white wall shields the outermost curtain-wall bays.
    const tail = (k: number) => 1 - (exposed ? 0.182 : 0.125) + (k - 0.5) * 0.045
    grid(
      metal,
      8,
      12,
      (t, k) => {
        const tt = mix(tail(k), 1, t),
          u = rim(tt, -0.055)
        return pos(tt, u, mix(base - 0.019, height(tt, u) + 0.49, k))
      },
      pearl,
    )
    for (let i = 0; i < 11; i++)
      grid(
        metal,
        1,
        1,
        (k, v) => {
          const t = tail(k) - 0.071 + i * 0.0067 + v * 0.0032,
            u = rim(t, 0.28)
          return pos(t, u, mix(base + 0.52, height(t, u) - 1, k))
        },
        '#bdc0b8',
      )
    for (const e of [0.146, 0.86])
      for (let k = 0; k < 3; k++)
        grid(
          metal,
          1,
          1,
          (u, v) => {
            const t = 0.929 + k * 0.017 + u * 0.012,
              offset = rim(t, -0.079)
            return pos(t, offset, mix(base, height(t, offset), e) + v * 0.354)
          },
          '#44505a',
        )
  }
  // Vertical glass ends with exposed slab edges and a three-sided white frame.
  const h = q.half
  const outer = (u: number, k: number, t = 1) =>
    pos(t, h * (u * 2 - 1), mix(base, height(1, h * (u * 2 - 1)) + 0.5, k))
  grid(windows, 12, 1, (u, k) => outer(u, k, 0.979), '#e7eeeb', 2.6)
  for (let j = 0; j <= 20; j++)
    rail(b, outer(j / 20, 0, 0.984), outer(j / 20, 1, 0.984), 0.105, '#819599', 0.19)
  for (let j = 0; j <= 4; j++)
    grid(metal, 1, 1, (u, k) => outer(u, (j + 0.055 * k) / 4, 0.987), '#647478')
  for (const dir of [-1, 1]) {
    const from = dir === 1 ? 1 : 0
    grid(metal, 1, 1, (u, k) => outer(from - dir * u * 0.101, k), pearl)
    grid(metal, 1, 1, (u, k) => outer(u, from - dir * k * 0.061), pearl)
    grid(metal, 1, 1, (u, k) => outer(from - dir * 0.101, k, 1 - u * 0.026), silver)
    grid(metal, 1, 1, (u, k) => outer(u, from - dir * 0.061, 1 - k * 0.026), silver)
  }
  function shopfront(a: P, d: P) {
    const run = Math.hypot(d[0] - a[0], d[2] - a[2])
    const at = (u: number, y: number): P => [mix(a[0], d[0], u), y, mix(a[2], d[2], u)]
    const n = Math.ceil(run / 2.08)
    grid(windows, n, 1, (u, k) => at(u, mix(0.19, base, k)), '#b4c4c6', run / 11.54, 0.25)
    for (let j = 0; j < n; j++) rail(b, at(j / n, 0.16), at(j / n, base), 0.117, '#718184')
    for (const [y, w] of [
      [0.23, 0.22],
      [1.15, 0.065],
      [3.25, 0.13],
      [4.69, 0.19],
    ])
      rail(b, at(0, y), at(1, y), w, y === 1.15 ? warm : silver)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 15; j++) {
      const point = (s: number) => {
        const t = mix(groundStart, groundEnd, s / 15)
        return pos(t, side * widthAtGrade(t), 0)
      }
      shopfront(point(j), point(j + 1))
      if (j % 3 === 1) {
        const [x, , z] = point(j)
        b.pole(x, 2.66, z, 0.52, 5.14, pearl)
        b.pole(x, 0.48, z, 0.59, 0.77, silver)
      }
    }
    for (const t of [groundStart, groundEnd]) {
      const gap = q.shape === 3 ? 3.15 : 0
      shopfront(pos(t, gap * side, 0), pos(t, widthAtGrade(t) * side, 0))
    }
    if (q.shape === 3) shopfront(pos(groundStart, side * 3.15, 0), pos(groundEnd, side * 3.15, 0))
  }
}

export function flower(b: Batch) {
  const ui = { metal: new Sheets(), windows: new Sheets(), strip: new Sheets(), turf: new Sheets() }
  const { metal, strip } = ui
  const mats = materialSet()
  for (const q of leaves) leaf(b, q, ui)
  // Recessed oval courtyard. Keep the four approaches and the central axis open.
  for (let j = 0; j < 88; j++) {
    const pt = (i: number, d: number, y: number): P => {
      const a = (i * Math.PI) / 44
      return [d * 1.14 * Math.sin(a), y, cz + d * Math.cos(a)]
    }
    const floor = (r: number, R: number, y: number, clr: string) =>
      metal.quad(pt(j, r, y), pt(j + 1, r, y), pt(j + 1, R, y), pt(j, R, y), clr)
    const lip = (sheet: Sheets, r: number, y: number, h: number, clr: string) =>
      sheet.quad(pt(j, r, y), pt(j + 1, r, y), pt(j + 1, r, h), pt(j, r, h), clr)
    floor(7.76, 18.9, base - 0.027, '#bbb6ab')
    floor(7.76, 18.9, 6.218, '#c1c4c0')
    floor(7.76, 8.05, 6.94, pearl)
    floor(18.59, 18.9, 6.86, pearl)
    for (const r of [7.76, 18.9]) {
      lip(metal, r, base - 0.027, 6.94, pearl)
      lip(strip, r + (r === 7.76 ? -0.013 : 0.013), 5.38, 5.47, pearl)
    }
    for (const r of [8.39, 17.7]) floor(r, r + 0.132, base - 0.047, '#777875')
    for (const r of [8.73, 17.24]) {
      strip.quad(
        pt(j, r, base - 0.055),
        pt(j + 1, r, base - 0.055),
        pt(j + 1, r + 0.1, base - 0.055),
        pt(j, r + 0.1, base - 0.055),
        pearl,
      )
    }
    if (j % 2 === 0) {
      metal.quad(
        pt(j, 8.17, base - 0.049),
        pt(j + 0.029, 8.17, base - 0.049),
        pt(j + 0.012, 18.63, base - 0.049),
        pt(j, 18.63, base - 0.049),
        '#686c69',
      )
    }
  }
  for (const [x, , z] of supports) {
    b.pole(x, 2.65, z, 0.496, 5.11, pearl)
    b.pole(x, 0.48, z, 0.542, 0.74, silver)
    b.pole(x, 5.012, z, 0.696, 0.308, dark)
    b.pole(x, 4.895, z, 0.71, 0.081, '#f0d6a5')
  }
  ui.turf.emit(b, mats.garden)
  ui.windows.emit(b, mats.panes)
  metal.emit(b, mats.flat)
  strip.emit(b, mats.backlight)
}
