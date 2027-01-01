import { Batch } from '../world/batch'
import { grass, leaves, light, rng, surface, tile, wall } from '../world/materials'
import { rail, surface as mesh, type LocalBox } from './landmarkShapes'
import { deck, edge, foot, halfFlight, steps, greenSlope } from './terrace'
import { rotateFace } from './wenchangRoof'

const chalk = '#d9d5c8',
  slate = '#8f9189',
  stone = '#bab8b0'
const flight = foot - edge
const parapet = edge - 0.24,
  side = (edge + halfFlight) / 2
export const terraceBoxes: LocalBox[] = [[0, -parapet, 44, 0.5, deck + 1.16]]
for (const s of [-1, 1]) {
  terraceBoxes.push(
    [s * parapet, 0, 0.5, 44, deck + 1.16],
    [s * side, parapet, edge - halfFlight, 0.5, deck + 1.16],
    [s * halfFlight, edge + flight / 2, 0.45, flight + 0.4, deck + 1.16],
    [s * 13, 15.5, 1.7, 1.7, deck + 2],
    [s * 16.6, -12, 6.3, 6, deck + 1.2],
  )
}
const flagstone = surface('#b3afa3', 'tile', 8)
const blocks = surface('#b9b6ac', 'tile', 11)

function column(b: Batch, x: number, y: number, z: number) {
  b.box(x, y + 0.16, z, 0.4, 0.32, 0.4, stone)
  b.box(x, y + 0.69, z, 0.248, 0.98, 0.248, chalk)
  b.box(x, y + 1.119, z, 0.31, 0.081, 0.31, stone)
  b.pole(x, y + 1.21, z, 0.242, 0.1, stone)
  b.sphere(x, y + 1.325, z, 0.254, 0.241, 0.254, chalk)
}
function balusters(b: Batch, start: number, end: number, detail: boolean) {
  const n = Math.round((end - start) / 2.15),
    w = (end - start) / n
  b.box((start + end) / 2, deck + 0.11, parapet, end - start, 0.218, 0.33, stone)
  b.box((start + end) / 2, deck + 0.886, parapet, end - start, 0.132, 0.186, chalk)
  for (let i = 0; i < n; i++) {
    const x = start + w * i
    column(b, x, deck, parapet)
    if (!detail) continue
    b.box(x + w / 2, deck + 0.34, parapet, w - 0.25, 0.28, 0.14, chalk)
    for (let j = 1; j < 5; j++) b.box(x + (w * j) / 5, deck + 0.66, parapet, 0.102, 0.451, 0.14, stone)
    b.box(x + w / 2, deck + 0.34, parapet + 0.073, w - 0.56, 0.13, 0.025, stone)
    b.box(x + w / 2, deck + 0.34, parapet - 0.073, w - 0.56, 0.13, 0.025, stone)
  }
  if (end < edge - 1) column(b, end, deck, parapet)
}
function stair(b: Batch, detail: boolean) {
  const stride = flight / steps,
    rise = (deck - 0.12) / steps
  for (let i = 0; i < steps; i++) {
    const h = deck - rise * i,
      z = edge + stride * (i + 0.5)
    b.box(0, h / 2, z, 2 * halfFlight, h, stride + 0.002, i % 3 === 0 ? '#aba99f' : '#b1aea3')
    if (!detail) continue
    b.box(0, h - 0.024, z + stride * 0.493, halfFlight * 2, 0.044, 0.041, '#ceccbf')
    for (const s of [-1, 1]) {
      b.box(s * 1.712, h + 0.002, z, 0.009, 0.007, stride, slate)
      b.box(s * 2.985, h - 0.006, z, 0.076, 0.025, stride, '#838071')
    }
  }
  for (const s of [-1, 1]) {
    const x = halfFlight * s
    for (let j = 0; j <= 7; j++) {
      const z = foot - (j * flight) / 7,
        y = 0.12 + ((deck - 0.12) * j) / 7
      if (j < 7) column(b, x, y, z)
      if (j === 7) continue
      for (let i = 1; i < 5; i++)
        b.box(x, y + 0.57 + 0.12 * i, z - (flight * i) / 35, 0.132, 0.746, 0.11, chalk)
      b.box(x, y + 0.315, z - flight / 14, 0.39, 0.74, flight / 7, slate)
      if (j % 2 === 0) b.box(x - s * 0.205, y + 0.35, z, 0.028, 0.093, 0.12, light)
    }
    for (const h of [0.2, 0.953])
      rail(
        b,
        [x, deck + h, edge],
        [x, 0.12 + h, foot],
        h < 0.5 ? 0.423 : 0.229,
        chalk,
        h < 0.5 ? 0.31 : 0.149,
      )
  }
}
const slopeGrass = grass.clone()
slopeGrass.side = 2
function slope(b: Batch, detail: boolean) {
  const g = mesh('wc-garden', 72, 72, (s, t) => {
    const x = s * 72 - 36,
      z = t * 72 - 36
    const clearance = Math.max(Math.abs(x), Math.abs(z))
    return [x, clearance < 21 || (Math.abs(x) < 3.7 && z > 20) ? -0.3 : greenSlope(x, z) - 0.008, z]
  })
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 73) / 4, Math.floor(i / 73) / 4)
  b.add(g, 0, 0, 0, 1, 1, 1, slopeGrass, 0, 0, 0, undefined, false)
  const r = rng(116)
  const tints = ['#3c612e', '#627b38', '#658541', '#3e6137', '#6d843c']
  for (let i = 0; i < 310; i++) {
    const t = i * 2.39996,
      rad = 22.5 + r() * 9.45
    const k = rad / Math.max(Math.abs(Math.sin(t)), Math.abs(Math.cos(t)))
    const x = Math.sin(t) * k,
      z = Math.cos(t) * k
    if (z > 0 && Math.abs(x) < 5.26) continue
    const s = 0.547 + r() ** 2 * 1.38,
      y = greenSlope(x, z) + 0.284 * s
    b.sphere(x, y, z, 1.834 * s, s, s * 1.741, tints[i % 5])
    if (!detail) continue
    for (let j = 0; j < 6; j++) {
      const a = t + j * 2.38
      b.panel(
        x + s * 0.645 * Math.cos(a),
        y + (0.291 + r() * 0.397) * s,
        z + s * 0.645 * Math.sin(a),
        s * 1.337,
        s * 0.953,
        leaves,
        a,
        r() * 2.4 - 1.34,
        tints[(i + j) % 5],
      )
    }
  }
}
function entryLantern(b: Batch, x: number, z: number) {
  const y = deck
  b.box(x, y + 0.134, z, 1.67, 0.266, 1.67, slate)
  b.box(x, y + 0.316, z, 1.33, 0.127, 1.33, chalk)
  b.pole(x, y + 0.77, z, 0.725, 0.901, stone)
  b.box(x, y + 1.286, z, 1.199, 0.153, 1.199, slate)
  b.box(x, y + 1.704, z, 0.707, 0.761, 0.707, light)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) b.box(x + s * 0.412, y + 1.715, z + t * 0.412, 0.145, 0.845, 0.145, stone)
  b.box(x, y + 2.197, z, 1.45, 0.212, 1.45, '#86837a')
  b.box(x, y + 2.346, z, 0.915, 0.151, 0.915, slate)
  b.sphere(x, y + 2.57, z, 0.31, 0.411, 0.31, chalk)
}
function garden(b: Batch, x: number, z: number) {
  const r = rng(x > 0 ? 416 : 356)
  b.box(x, deck + 0.28, z, 6.34, 0.56, 6, slate)
  b.box(x, deck + 0.56, z, 6.4, 0.137, 6.07, chalk)
  b.box(x, deck + 0.63, z, 6.05, 0.083, 5.71, '#555137')
  b.pole(x, deck + 2, z, 0.456, 3.7, '#544238', 0, -0.153)
  for (let i = 0; i < 7; i++) {
    const t = 2.4 * i,
      d = (7 - i) * 0.267
    const a = d * Math.cos(t),
      c = d * Math.sin(t),
      y = deck + 2.83 + i * 0.53
    rail(b, [x + 0.24, y - 1.16, z], [x + a, y, z + c], 0.176, '#584532')
    for (let j = 0; j < 8; j++)
      b.sphere(
        x + a + r() * 1.7 - 0.85,
        y + r() * 0.56,
        z + c + r() * 1.7 - 0.85,
        1.61 + r(),
        0.86 + r() * 0.67,
        1.71,
        ['#36543d', '#475f3c', '#65783d'][j % 3],
      )
  }
  for (let i = 0; i < 51; i++)
    b.sphere(
      x + 5 * (r() - 0.5),
      deck + 0.7 + r() * 0.41,
      z + 4.9 * (r() - 0.5),
      1.16,
      0.87,
      1.06,
      i % 2 ? '#5d7138' : '#71803d',
    )
}
export function courtyard(b: Batch, detail: boolean) {
  slope(b, detail)
  b.box(0, deck / 2, 0, 44, deck - 0.022, 44, wall, 0, 0, 0, '#aea99b')
  b.ground(0, deck, 0, 44, 44, flagstone, 5.7)
  b.ground(0, deck + 0.011, 15.3, 6.6, 13.4, tile, 6.4)
  for (const s of [-1, 1]) {
    b.box(3.21 * s, deck + 0.012, 15.3, 0.204, 0.013, 13.4, slate)
    entryLantern(b, 13 * s, 15.5)
    garden(b, 16.6 * s, -12)
  }
  b.ao(0, 0, 33, 33, deck + 0.024)
  b.ao(0, 9, 17, 9, deck + 0.025)
  rotateFace(b, (face) => {
    for (let i = -2; i <= 2; i++) b.box(i * 8.8, deck / 2, 22, 8.799, deck, 0.14, blocks)
    b.box(0, deck - 0.19, 22, 44.54, 0.38, 0.551, stone)
    b.box(0, deck - 0.412, 22, 44.33, 0.089, 0.378, slate)
    b.box(0, 0.38, 22, 44.522, 0.76, 0.511, slate)
    if (face === 0) {
      balusters(b, -parapet, -halfFlight, detail)
      balusters(b, halfFlight, parapet, detail)
    } else balusters(b, -parapet, parapet, detail)
  })
  stair(b, detail)
}
