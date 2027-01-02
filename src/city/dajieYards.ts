import { block, type Batch } from '../world/batch'
import { tile } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'
import { flowerBox } from './facadeLife'
import { lantern } from './landmarkShapes'
import type { Lot } from './types'

// Original back courts for the illustrated street. No surveyed building or
// parcel is represented. Work in the parent frontage's local axes (+Z south).
type Piece = { kind: 'wall' | 'house' | 'wing'; x: number; z: number; w: number; d: number; h: number }
function yard(l: Lot) {
  const [, , , width, depth, height, style] = l
  // Only the wide western frontage, the little two-storey shop next to it,
  // the lower pitched shop and the broad shallow central lot have room.
  // Leave both ends, the curved corner and the Wenfeng Road return clear.
  const index =
    width > 13
      ? 0
      : height < 9 && width < 11
        ? 1
        : style === 'house' && height < 13
          ? 2
          : depth < 8.6 && width > 10
            ? 3
            : -1
  if (index < 0) return
  const side = index % 2 ? -1 : 1
  const w = Math.min(width - 1.16, 12.58),
    d = [5.9, 5.16, 5.63, 5.4][index]
  const h = [6.39, 3.47, 6.05, 6.62][index],
    rise = index === 1 ? 1.42 : 1.69
  const gate = -depth * 0.5 - [3.82, 4.6, 3.49, 4.34][index]
  const inner = gate - 3.22
  const entrance = side * w * 0.19,
    pass = 1.98
  const parts: Piece[] = [{ kind: 'house', x: 0, z: inner - d / 2, w, d, h }]
  for (const s of [-1, 1]) {
    const length = w / 2 - s * entrance - pass / 2
    parts.push({ kind: 'wall', x: (s * (w - length)) / 2, z: gate, w: length, d: 0.273, h: rise })
    const wing = s < 0 && index === 0
    const span = wing ? 2.69 : 0.277
    parts.push({
      kind: wing ? 'wing' : 'wall',
      x: (s * (w - span)) / 2,
      z: (gate + inner) / 2,
      w: span,
      d: gate - inner,
      h: wing ? 3.135 : rise,
    })
  }
  return { index, gate, inner, entrance, pass, parts, w, d }
}

export function yardBody(l: Lot) {
  const plan = yard(l)
  if (!plan) return
  const [x, z, a] = l,
    c = Math.cos(a),
    s = Math.sin(a)
  for (const p of plan.parts) block(x + p.x * c + p.z * s, z - p.x * s + p.z * c, p.w, p.d, p.h, a)
  for (const side of [-1, 1]) {
    const u = plan.entrance + side * (plan.pass / 2 + 0.114)
    block(x + u * c + plan.gate * s, z - u * s + plan.gate * c, 0.248, 0.413, 2.599, a)
  }
}

const blue = '#414848',
  timber = '#643e2b',
  stone = '#77736b',
  half = Math.PI / 2
// Straight tiled village eaves, without the raised temple roof corners.
function tiledRoof(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  hi: boolean,
  gate = false,
) {
  const pitch = gate ? 0.268 : 0.339,
    run = d / 2 + 0.28,
    down = Math.tan(pitch) * run
  for (const s of [-1, 1]) {
    const v = z + (s * run) / 2
    b.box(x, y + down / 2, v, w + 0.42, 0.116, run / Math.cos(pitch), blue, s * pitch)
    if (hi) {
      panel(
        b,
        52,
        x,
        y + down / 2 + 0.069,
        v + s * 0.02,
        w + 0.42,
        run / Math.cos(pitch),
        s > 0 ? 0 : Math.PI,
        pitch - half,
        Math.ceil(w / 1.53),
        gate ? 1 : 3,
      )
      b.box(x, y - 0.053, z + s * (run - 0.023), w + 0.446, 0.149, 0.104, timber)
    }
  }
  if (!gate) {
    for (let i = 0; i < 10; i++) {
      const step = down / 10
      b.box(
        x,
        y + (i + 0.5) * step,
        z,
        w,
        step + 0.003,
        2 * run * (1 - (i + 1) / 10) + 0.049,
        '#c4b69c',
      )
    }
  }
  b.pole(x, y + down + 0.074, z, 0.183, w + 0.582, blue, 0, half)
}

function cottage(b: Batch, p: Piece, index: number, hi: boolean) {
  const { x, z, w, h, d } = p,
    front = z + d / 2,
    small = p.kind === 'wing'
  const tone = ['#e5d9c1', '#c4bcab', '#e2dcd0', '#e0d3b8'][index]
  b.box(x, h / 2, z, w, h, d, plaster(), 0, 0, 0, tone)
  b.box(x, 0.416, z, w + 0.061, 0.822, d + 0.06, stone)
  tiledRoof(b, x, h, z, w, d, hi)
  if (!hi) return
  if (small) {
    panel(b, 48, x + w / 2 + 0.012, 1.692, z, 1.784, 1.52, half)
    b.box(x + w / 2 + 0.066, 0.904, z, 0.282, 0.095, 2, timber)
    b.box(x, 2.642, front + 0.041, w, 0.153, 0.171, timber)
    return
  }
  const n = w > 10 ? 5 : 3,
    span = w / n
  for (const side of [-1, 1]) {
    panel(b, 53, x, 0.493, z + side * (d / 2 + 0.042), w, 0.623, side > 0 ? 0 : Math.PI, 0, n)
    for (const y of h > 5 ? [1.756, 4.499] : [1.756]) {
      panel(b, 49, x + side * (w / 2 + 0.017), y, z, d * 0.586, 1.469, side * half, 0, 2)
      panel(b, 48, x, y, z - d / 2 - 0.017, w * 0.823, 1.409, Math.PI, 0, n)
    }
    b.box(x + side * (w / 2 - 0.09), h / 2, front + 0.018, 0.171, h, 0.144, timber)
  }
  for (let k = 0; k < n; k++) {
    const u = x + (k + 0.5 - n / 2) * span
    const door = k === Math.floor(n / 2)
    if (door) {
      b.box(u, 1.37, front + 0.057, 1.81, 2.59, 0.162, timber)
      panel(b, 54, u, 1.344, front + 0.146, 1.636, 2.332)
      for (const s of [-1, 1])
        b.pole(u + s * 0.143, 1.358, front + 0.176, 0.076, 0.053, '#b99b59', half)
      b.box(u, 2.739, front + 0.168, 2.146, 0.146, 0.547, timber)
    } else {
      panel(b, 49, u, 1.754, front + 0.027, span * 0.63, 1.416)
      b.box(u, 0.995, front + 0.111, span * 0.69, 0.092, 0.265, stone)
      if ((k + index) % 3 === 0) flowerBox(b, u, 1.027, front + 0.187, 1.034, k + index)
    }
    if (h > 5) {
      b.box(u, 4.564, front + 0.021, span * 0.812, 1.928, 0.128, timber)
      panel(b, 48 + (index % 2), u, 4.565, front + 0.089, span * 0.762, 1.799)
      b.box(u, 3.571, front + 0.157, span * 0.85, 0.112, 0.381, timber)
      runoff(b, u, 3.527, front + 0.014, span * 0.747, 0.41)
    }
  }
  if (h > 5) {
    b.box(x, 3.138, front + 0.059, w, 0.135, 0.254, timber)
    if (index === 3)
      for (let i = 0; i <= n * 3; i++)
        b.box(x + (i / (n * 3) - 0.5) * (w - 0.19), 3.094, front + 0.258, 0.118, 0.17, 0.564, timber)
  }
}

export function dajieYards(b: Batch, l: Lot, hi: boolean) {
  const plan = yard(l)
  if (!plan) return
  // All parts use local offsets directly. No writes to b.parent or to barriers here.
  const { gate, inner, parts, entrance, pass, w, d, index } = plan
  // The service lane links the four entrances behind the frontage. Lay
  // the continuous paving once, underneath individual courtyard aprons.
  if (index === 0) {
    b.ground(32.05, 0.114, -6.06, 80.86, 5.69, tile, 2.35)
    for (const [x, w] of [
      [9.83, 3.28],
      [57.46, 10.93],
    ]) {
      b.ground(x, 0.115, 0.98, w, 9.48, tile, 2.35)
      if (hi)
        for (const edge of [-1, 1])
          b.box(x + edge * (w / 2 - 0.122), 0.074, 0.79, 0.212, 0.091, 9.37, '#68665d')
    }
    if (hi)
      for (let i = 0; i < 7; i++) {
        const x = i * 11.5 - 2.6
        b.box(x, 0.088, -5.02, 0.676, 0.067, 0.364, '#565754')
        for (let n = -3; n <= 3; n++) b.box(x + n * 0.081, 0.126, -5.02, 0.046, 0.014, 0.29, '#333736')
      }
  }
  b.ground(0, 0.118, inner + (gate - inner) / 2, w + 0.77, gate - inner + 1.62, tile)
  b.ground(entrance, 0.119, gate + 1.547, pass + 0.23, 3.425, tile)
  b.ao(0, inner - d / 2, w * 1.36, d * 1.6, 0.12)
  for (const p of parts) {
    if (p.kind !== 'wall') {
      cottage(b, p, index, hi)
      continue
    }
    const { x, z, w, d, h } = p
    b.box(x, h / 2, z, w, h, d, plaster(), 0, 0, 0, '#e3dbc8')
    b.box(x, 0.319, z, w + 0.019, 0.631, d + 0.019, stone)
    b.box(x, h, z, w + 0.114, 0.119, d + 0.115, blue)
    if (!hi) continue
    b.box(x, h - 0.113, z, w + 0.046, 0.059, d + 0.052, '#999381')
    if (w > d) {
      panel(b, 53, x, 0.381, z + d / 2 + 0.016, w, 0.468, 0, 0, Math.ceil(w / 1.48))
      if (w > 3.7) {
        b.box(x, 1.093, z + 0.156, 1.192, 0.622, 0.078, stone)
        panel(b, 48, x, 1.093, z + 0.202, 1.078, 0.512)
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = entrance + side * (pass / 2 + 0.114)
    b.box(x, 1.309, gate, 0.213, 2.581, 0.378, timber)
    b.box(x, 0.343, gate, 0.248, 0.682, 0.413, stone)
    if (hi) b.box(x, 2.374, gate, 0.263, 0.162, 0.744, timber)
  }
  b.box(entrance, 2.568, gate, pass + 0.532, 0.205, 0.38, timber)
  b.box(entrance, 2.75, gate, pass + 0.62, 0.202, 0.667, timber)
  tiledRoof(b, entrance, 2.761, gate, pass + 0.611, 0.696, hi, true)
  if (hi) {
    const x = entrance + (index % 2 ? 1 : -1) * (pass / 2 + 0.142)
    b.box(x, 2.278, gate + 0.244, 0.053, 0.057, 0.59, timber)
    lantern(b, x, 2.037, gate + 0.495, 0.229)
    b.ao(entrance, gate, pass + 0.591, 1.372, 0.123)
  }
}
