import type { Batch } from '../world/batch'
import { sign, tile } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'
import { type Landmark, type LocalBox, rail, lantern, courses } from './landmarkShapes'
import { finishes } from './heritageMaterials'
import {
  houses,
  wingFront,
  wingInner,
  bridal,
  eastHouse,
  lanternHouse,
  furniture,
  atrium,
  hallLevel,
  passage,
  setback,
} from './sedanFloor'
import { furnish } from './sedanCraft'

const sides = [-1, 1],
  half = Math.PI / 2
const timber = '#643925',
  ink = '#37251e',
  slate = '#525451'
const walls: LocalBox[] = [],
  wings: LocalBox[] = [],
  posts: LocalBox[] = []
for (const h of houses) {
  const { center: x, width: w, rear, front, roof, gap } = h,
    depth = front - rear
  const shutter = (w - gap) / 2
  walls.push([x, rear + 0.125, w, 0.25, roof])
  for (const s of sides)
    walls.push(
      [x + s * (w / 2 - 0.123), (rear + front) / 2, 0.246, depth - 0.48, roof],
      [x + (s * (gap + shutter)) / 2, front - 0.135, shutter, 0.27, roof],
    )
  if (h === bridal) {
    const span = w / 2 - wingInner
    for (const s of sides)
      wings.push([
        s * (wingInner + span / 2),
        (front + wingFront) / 2,
        span,
        wingFront - front,
        roof - 0.743,
      ])
  }
  if (h === eastHouse) {
    for (const s of sides)
      for (const t of sides)
        posts.push([
          atrium[0] + (s * atrium[2]) / 2,
          atrium[1] + (t * atrium[3]) / 2,
          0.199,
          0.199,
          roof,
        ])
  }
}

function bay(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
  blind = false,
) {
  const { wood, lattice } = finishes()
  const side = Math.sin(angle),
    face = Math.cos(angle)
  const shift = (u: number, k: number) => [x + u * face + k * side, z - u * side + k * face]
  b.box(x, y, z, w + 0.092, h + 0.141, 0.099, ink, 0, angle)
  const [u, v] = shift(0, 0.054)
  if (blind) panel(b, 48, u, y, v, w, h, angle)
  else b.panel(u, y, v, w, h, lattice, angle)
  for (const s of sides) {
    const [xx, zz] = shift(s * (w / 2 + 0.012), 0.089)
    b.box(xx, y, zz, 0.074, h + 0.148, 0.113, wood, 0, angle)
    b.box(u, y + s * (h / 2 + 0.013), v, w + 0.144, 0.097, 0.149, timber, 0, angle)
  }
  for (const d of w < 1.125 ? [0] : [-0.25, 0, 0.25]) {
    const [xx, zz] = shift(w * d, 0.079)
    b.box(xx, y, zz, 0.032, h, 0.046, timber, 0, angle)
  }
}
function ridge(b: Batch, x: number, z: number, w: number, d: number, h: number, runout = 0.408) {
  const angle = 0.336
  const run = d / 2 + runout
  const top = h + (d / 2) * Math.tan(angle)
  const eave = top - run * Math.tan(angle)
  const length = run / Math.cos(angle)
  const { wood } = finishes()
  for (const s of sides) {
    const y = (eave + top) / 2
    const hw = w + 0.212
    b.box(x, y, z + (s * run) / 2, hw, 0.166, length, slate, s * angle)
    panel(
      b,
      52,
      x,
      y + 0.08,
      z + s * (run / 2 + 0.031),
      hw,
      length,
      s > 0 ? 0 : Math.PI,
      angle - half,
      Math.ceil(w / 1.36),
      Math.ceil(run / 1.62),
    )
    const vz = z + s * run
    b.box(x, eave - 0.113, vz - s * 0.094, hw, 0.157, 0.138, wood)
    const n = Math.ceil(w / 0.164)
    for (let i = 0; i < n; i++) {
      const u = x + hw * ((i + 0.5) / n - 0.5)
      b.pole(u, eave - 0.022, vz, 0.109, 0.142, i % 3 ? slate : '#777467', half)
      if (i % 2 === 0) b.box(u, eave - 0.121, vz - s * 0.307, 0.087, 0.102, 0.648, ink, s * angle)
    }
    // A stepped end wall fills the gable, including the sheltered returns.
    for (let k = 0; k < 9; k++) {
      const t = (k + 0.5) / 9,
        vv = z + (s * t * d) / 2
      const height = (top - h) * (1 - t) + 0.156
      for (const edge of sides) {
        const u = x + edge * (w / 2 - 0.061)
        b.box(
          u,
          h + height / 2 - 0.093,
          vv,
          0.177,
          height,
          d / 18 + 0.01,
          k % 3 ? '#d6cfc0' : '#c8c1af',
        )
      }
    }
  }
  b.box(x, top + 0.056, z, w + 0.346, 0.209, 0.234, '#66645a')
  b.pole(x, top + 0.162, z, 0.142, w + 0.368, slate, 0, half)
  for (const s of sides) b.box(x + (s * w) / 2, top + 0.157, z, 0.174, 0.353, 0.289, slate)
}
function roofAndCeiling(b: Batch, h: typeof bridal) {
  const { width: w, front, rear, center: x, roof } = h
  const { wood } = finishes()
  const ceiling = (u: number, v: number, a: number, d: number) => {
    b.box(u, 3.464, v, a, 0.167, d, wood)
    const n = Math.ceil(d / 0.481)
    for (let i = 0; i < n; i++) b.box(u, 3.336, v + ((i + 0.5) / n - 0.5) * d, a, 0.125, 0.097, timber)
  }
  if (h === eastHouse) {
    // The small open well and its framing are a design decision. Split the
    // ceiling and the roof around it so light and rain fall through a real void.
    const [u, v, breadth, depth] = atrium,
      left = u - breadth / 2,
      right = u + breadth / 2
    const a = v - depth / 2,
      c = v + depth / 2
    for (const [lo, hi] of [
      [rear, a],
      [c, front],
    ]) {
      ceiling(x, (lo + hi) / 2, w, hi - lo)
      ridge(b, x, (lo + hi) / 2, w, hi - lo, roof, 0.188)
    }
    for (const [lo, hi] of [
      [x - w / 2, left],
      [right, x + w / 2],
    ]) {
      ceiling((lo + hi) / 2, v, hi - lo, depth)
      ridge(b, (lo + hi) / 2, v, hi - lo, depth, roof - 0.214, 0.046)
    }
    for (const s of sides) {
      const r = s < 0 ? left : right,
        q = s < 0 ? a : c
      b.box(r, 3.226, v, 0.223, 0.229, depth + 0.221, wood)
      b.box(u, 3.221, q, breadth + 0.095, 0.236, 0.246, wood)
      b.box(r, 4.967, v, 0.151, 3.081, depth, timber)
      b.box(u, 4.967, q, breadth, 3.077, 0.142, timber)
      bay(b, r - s * 0.086, 4.916, v, 1.792, 1.659, -s * half)
      bay(b, u, 4.991, q - s * 0.086, 2.01, 1.757, s > 0 ? Math.PI : 0)
    }
  } else {
    ceiling(x, (front + rear) / 2, w, front - rear)
    ridge(b, x, (front + rear) / 2, w, front - rear, roof)
  }
  for (const v of [front - 0.356, rear + 0.391]) b.box(x, 3.218, v, w, 0.218, 0.267, wood)
}
function house(b: Batch, h: typeof bridal) {
  const { center: x, width: w, front, rear, gap, roof, name } = h,
    z = (front + rear) / 2
  const { wood, stone } = finishes()
  const old = h === lanternHouse,
    hero = h === bridal
  const tint = hero ? '#e1ccb0' : old ? '#d3c6aa' : '#e8e0d2'
  b.box(x, 0.114, z, w, 0.188, front - rear, tile)
  b.ground(x, hallLevel, z, w, front - rear, tile, 2.49)
  b.ao(x, z, w * 1.53, (front - rear) * 1.654, hallLevel + 0.004)
  b.box(x, (roof + 3.038) / 2, front - 0.134, w, roof - 3.038, 0.268, plaster(), 0, 0, 0, tint)
  roofAndCeiling(b, h)
  for (const s of sides) {
    const u = x + s * (w / 2 - 0.264)
    b.box(u, 0.442, z, 0.122, 0.478, front - rear, timber)
    b.box(u, 2.959, z, 0.143, 0.176, front - rear, timber)
    // Paired doors fold into the jambs, keeping the full central path open.
    const edge = x + s * (gap / 2 - 0.052)
    b.box(edge, 1.716, front - 0.459, 0.126, 3.061, 0.878, wood)
    bay(b, edge - s * 0.075, 1.964, front - 0.459, 0.649, 1.35, -s * half)
    b.pole(edge - s * 0.149, 1.212, front - 0.698, 0.076, 0.135, '#ac7b42', 0, half)
    for (const step of [0, 1, 2]) {
      const px = x + s * (gap / 2 + 0.108 + ((w / 2 - gap / 2 - 0.24) * step) / 2)
      b.box(px, roof / 2, front + 0.02, 0.188, roof, 0.154, wood)
      b.box(px, 0.377, front + 0.057, 0.266, 0.451, 0.264, stone)
      b.box(px, 3.311, front + 0.102, 0.368, 0.163, 0.422, timber)
    }
    const width = w / 2 - gap / 2
    for (let i = 0; i < 2; i++) {
      const dx = x + s * (gap / 2 + (width * (i + 0.5)) / 2)
      if (!hero) {
        bay(b, dx, 1.728, front + 0.038, width * 0.398, 1.54, 0, !old)
        b.box(dx, 0.882, front + 0.09, width * 0.465, 0.104, 0.304, stone)
        runoff(b, dx, 0.811, front + 0.008, width * 0.423, 0.424)
      }
      bay(b, dx, 1.707, front - 0.302, width * 0.409, 1.62, Math.PI)
      b.box(dx, 0.721, front - 0.309, width * 0.481, 0.388, 0.119, timber)
    }
    for (let i = 0; i < 2; i++) {
      const u = x + s * ((w * (i + 0.551)) / 4)
      bay(b, u, 1.8, rear + 0.284, w * 0.195, 1.629, 0, h === eastHouse)
      bay(b, u, 4.834, rear - 0.039, w * 0.183, 1.657, Math.PI, true)
    }
    if (!hero)
      lantern(b, x + s * (gap * 0.5 + 0.29), 2.638, front + 0.514, 0.382, old ? '#e59d49' : '#e0bf89')
  }
  const bays = hero ? 5 : old ? 4 : 3,
    spacing = w / bays
  for (let i = 0; i < bays; i++) {
    const u = x + (i - (bays - 1) / 2) * spacing
    bay(b, u, roof * 0.754, front + 0.05, spacing * (old ? 0.837 : 0.752), 1.753, 0, h === eastHouse)
    b.box(u, roof * 0.754 - 0.997, front + 0.16, spacing * 0.933, 0.124, 0.43, timber)
  }
  b.box(x, 3.507, front + 0.095, w, 0.177, 0.311, ink)
  b.box(x, roof - 0.275, front + 0.073, w, 0.173, 0.181, wood)
  for (const s of sides) {
    b.box(x + s * (w / 2 - 0.118), 1.868, front + 0.159, 0.233, 3.061, 0.273, timber)
    b.box(x + s * (w / 2 - 0.118), 0.358, front + 0.165, 0.327, 0.425, 0.371, stone)
  }
  b.box(x, 3.064, front + 0.117, gap + 0.341, 0.256, 0.27, wood)
  const board = hero ? 2.048 : 1.338
  b.box(x, 3.223, front + 0.249, board + 0.121, hero ? 0.698 : 0.448, 0.124, ink)
  b.panel(
    x,
    3.225,
    front + 0.32,
    board,
    hero ? 0.591 : 0.352,
    sign(name, hero ? '#673420' : '#27434b', hero ? '#ffcf72' : '#f4eed4', hero ? 3.49 : 3.8),
  )
  b.box(x, 0.183, front + 0.016, gap + 0.187, 0.111, 0.695, stone)
  b.box(x, 0.222, front - 0.048, gap, 0.082, 0.141, wood)
}
function courtyard(b: Batch) {
  const { wood, stone } = finishes()
  for (const [u, v, w, d, h] of wings) {
    const s = Math.sign(u),
      edge = wingInner * s
    b.box(u, h / 2, v, w, h, d, plaster(), 0, 0, 0, '#d5c3a9')
    b.box(u, 0.458, v, w + 0.036, 0.91, d + 0.039, courses())
    ridge(b, u, v, w, d, h, 0.336)
    for (const level of [1.792, 4.625]) {
      bay(b, u, level, wingFront + 0.036, w * 0.717, 1.567)
      for (let i = -1; i <= 1; i++)
        bay(b, edge - s * 0.051, level, v + i * 2.095, 1.641, 1.587, -s * half)
    }
    for (const j of [-1, 0, 1]) {
      const x = u + j * (w / 2 - 0.099)
      b.box(x, h / 2, wingFront + 0.079, 0.158, h, 0.184, wood)
      b.box(x, 0.441, wingFront + 0.095, 0.265, 0.641, 0.241, stone)
    }
    b.box(u, 3.336, wingFront + 0.102, w, 0.229, 0.289, wood)
    b.box(edge - s * 0.072, 3.336, v, 0.327, 0.208, d, wood)
    b.box(edge - s * 0.082, 3.548, v, 0.564, 0.078, d, slate, 0, 0, s * 0.32)
    for (let i = 0; i < 4; i++) {
      const z = wingFront - 0.168 - i * 2.114
      b.box(edge - s * 0.052, h / 2, z, 0.186, h, 0.179, wood)
      b.box(edge - s * 0.063, 0.491, z, 0.231, 0.581, 0.246, stone)
      if (i !== 3) {
        rail(b, [edge - s * 0.059, 2.872, z], [edge - s * 0.461, 3.382, z], 0.087, timber)
        lantern(b, edge - s * 0.421, 2.722, z - 0.128, 0.387)
      }
    }
    const outside = s * (bridal.width / 2 + 0.026)
    // The west gable faces the entrance lane. Keep the slit between the
    // houses clear of projecting windows beyond the exposed part.
    if (s < 0) {
      for (const level of [1.879, 4.668]) bay(b, outside, level, 4.419, 1.554, 1.391, -half, true)
      for (const z of [3.328, 5.623]) {
        b.box(outside, h / 2, z, 0.152, h, 0.136, wood)
        b.box(outside, 0.491, z, 0.223, 0.678, 0.235, stone)
      }
    }
    for (const y of [3.336, h - 0.159]) b.box(outside, y, v, 0.156, 0.174, d, wood)
    const down = outside + s * 0.103
    b.pole(down, h * 0.49, 5.84, 0.098, h - 0.256, '#747570')
    for (const y of [0.389, 1.276, 3.171, 4.93]) b.pole(down, y, 5.84, 0.136, 0.052, ink)
    rail(b, [down, 0.347, 5.84], [down + s * 0.121, 0.179, 5.943], 0.097, '#777b72')
    rail(b, [down, h - 0.207, 5.84], [outside, h - 0.166, 6.193], 0.104, '#757771')
    b.box(edge, 0.132, v, 0.379, 0.067, d, slate)
    for (let i = 0; i < 26; i++)
      b.box(edge - s * 0.151, 0.17, v + (i - 12.5) * 0.254, 0.225, 0.021, 0.041, '#988670')
    b.box(s * 1.724, 0.281, 5.812, 0.607, 0.25, 0.516, stone)
    b.box(s * 1.724, 0.445, 5.812, 0.473, 0.121, 0.418, ink)
    b.sphere(s * 1.724, 0.578, 5.812, 0.426, 0.353, 0.388, stone)
  }
  // The courtyard is open at the front. No roof or invisible wall across the lane.
  b.box(0, 0.106, 2.59, 4.51, 0.072, 7.048, stone)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 3; j++) {
      b.box(
        (j - 1) * 1.298,
        0.135,
        -0.418 + i * 0.735,
        1.286,
        0.03,
        0.725,
        stone,
        0,
        0,
        0,
        (j + i) % 3 ? '#ebd9c3' : '#f7e2bf',
      )
    }
}
const streetFixtures: LocalBox[] = [
  [18.19, 8.91, 0.281, 7.72, 2.38],
  [-15.48, 3.685, 2.531, 0.63, 0.611],
  [15.295, 5.88, 2.478, 0.658, 0.611],
]
const pots: LocalBox[] = [
  [-16.624, 4.925, 0.74, 0.74, 1.321],
  [17.053, 6.035, 0.82, 0.82, 1.43],
  [4.977, 6.691, 0.639, 0.639, 1.028],
  [-4.977, 6.691, 0.681, 0.681, 1.058],
]
function streetDetails(b: Batch) {
  const { wood, stone } = finishes()
  const [[x, z, w, d, h], ...benches] = streetFixtures
  b.box(x, h / 2, z, w, h, d, plaster(), 0, 0, 0, '#cac2ab')
  b.box(x, 0.39, z, w + 0.023, 0.724, d, courses())
  b.box(x, h + 0.036, z, 0.66, 0.094, d + 0.414, slate)
  b.box(x, h + 0.11, z, 0.313, 0.096, d + 0.578, slate)
  for (const v of [6.484, 8.91, 11.34]) {
    bay(b, x - w / 2 - 0.017, 1.482, v, 1.391, 0.877, -half)
    b.box(x - 0.112, 0.962, v, 0.323, 0.083, 1.657, stone)
  }
  for (const s of sides) {
    b.box(x, h / 2, z + s * (d / 2 - 0.109), w + 0.086, h + 0.066, 0.317, courses())
    for (let i = 0; i < 51; i++)
      b.pole(
        x + s * 0.191,
        h + 0.097,
        z + (i - 25) * 0.159,
        0.124,
        0.364,
        '#616059',
        0,
        half - s * 0.201,
      )
  }
  for (const [u, v, width] of benches) {
    for (const s of sides) {
      b.box(u + s * (width / 2 - 0.394), 0.362, v, 0.133, 0.446, 0.559, stone)
      b.box(u, 0.575, v + s * 0.146, width, 0.098, 0.279, wood)
      b.box(u, 0.447, v + s * 0.167, width - 0.295, 0.169, 0.071, timber)
    }
    b.ao(u, v, width * 1.56, 1.131, 0.131)
  }
  for (const [u, v, width, , height] of pots) {
    b.ao(u, v, width * 1.94, width * 1.96, 0.129)
    b.pole(u, 0.188, v, width * 0.73, 0.132, '#6c4334')
    b.pole(u, 0.366, v, width * 0.867, 0.355, '#91543b')
    b.pole(u, 0.524, v, width, 0.084, '#ae7856')
    b.pole(u, 0.566, v, width * 0.823, 0.032, '#513020')
    b.pole(u, 0.683, v, 0.06, 0.332, timber)
    for (let j = 0; j < 9; j++) {
      const r = j * 2.436,
        t = j / 9,
        c = Math.cos(r),
        s = Math.sin(r)
      const out = width * (0.43 - t * 0.262),
        y = 0.622 + (height - 0.752) * t
      rail(b, [u, 0.584, v], [u + out * c, y, v + out * s], 0.025, '#65502c')
      b.sphere(
        u + out * c,
        y + 0.079,
        v + out * s,
        0.316,
        0.242,
        0.299,
        ['#5a7431', '#47643b', '#7c8a41'][j % 3],
      )
      if (j % 3)
        b.sphere(u + out * c * 1.23, y + 0.145, v + out * s * 1.23, 0.081, 0.086, 0.079, '#d79338')
    }
  }
  // A grating along the eave dripline, with a stone bridge at each front door.
  for (const { center, front, width, gap } of houses) {
    if (center === 0) continue
    for (const s of sides) {
      const span = (width - gap) / 2,
        dx = center + (s * (gap + span)) / 2
      b.box(dx, 0.122, front + 0.436, span, 0.022, 0.171, ink)
      const count = Math.ceil(span / 0.172)
      for (let j = 0; j < count; j++)
        b.box(dx + span * ((j + 0.5) / count - 0.5), 0.139, front + 0.436, 0.115, 0.018, 0.199, slate)
    }
  }
  for (let i = 0; i < 17; i++) {
    b.box(passage, 0.129, 6.337 + i * 0.651, 1.596, 0.012, 0.641, stone)
    b.box(0, 0.13, 6.337 + i * 0.651, 2.159, 0.012, 0.641, stone)
  }
}
function lane(b: Batch) {
  streetDetails(b)
  const { wood, stone } = finishes()
  b.ground(0.15, 0.122, 9.966 + setback / 2, 39.644, 8.14 + setback, tile, 2.23)
  b.ground(-12.29, 0.123, 4.539, 12.446, 3.5, tile, 2.43)
  b.ground(12.06, 0.123, 5.576, 12.256, 1.411, tile, 2.6)
  b.ground(passage, 0.124, 19.369 + setback, 2.616, 10.94, tile, 1.978)
  // A shallow street arch and a direction sign lead through the gap between shop backs.
  for (const s of sides) {
    const x = passage + s * 1.09
    b.box(x, 1.762, 23.031 + setback, 0.186, 3.304, 0.231, wood)
    b.box(x, 0.381, 23.031 + setback, 0.304, 0.54, 0.352, stone)
    rail(b, [x, 2.469, 23.031 + setback], [x - s * 0.489, 3.081, 23.031 + setback], 0.112, ink)
    b.box(x, 3.23, 23.031 + setback, 0.344, 0.153, 0.662, timber)
    lantern(b, x - s * 0.148, 2.545, 23.446 + setback, 0.299)
    b.box(passage + s * 1.144, 0.124, 18.417 + setback, 0.144, 0.069, 10.241, slate)
    for (let i = 0; i < 23; i++)
      b.box(passage + s * 1.144, 0.162, 13.681 + setback + i * 0.428, 0.119, 0.012, 0.169, '#9e9180')
  }
  b.box(passage, 3.14, 23.031 + setback, 2.52, 0.23, 0.206, timber)
  ridge(b, passage, 23.031 + setback, 2.516, 0.621, 3.378, 0.186)
  b.box(passage, 3.069, 23.181 + setback, 1.57, 0.49, 0.136, ink)
  b.panel(passage, 3.069, 23.262 + setback, 1.48, 0.419, sign('大街花轿行', '#702914', '#ffe7a3', 3.53))
  for (const x of [-9.101, -7.701]) b.box(x, 2.718, 3.114, 0.069, 0.296, 0.217, wood)
  b.box(-8.401, 2.702, 3.228, 1.849, 0.426, 0.102, ink)
  b.panel(-8.401, 2.702, 3.289, 1.799, 0.372, sign('花轿行    →', '#72371c', '#f9e6bc', 4.74))
  for (const x of [-10.917, -9.705]) b.box(x, 2.244, 13.593 + setback, 0.084, 0.271, 0.478, wood)
  b.box(-10.324, 2.245, 13.341 + setback, 1.621, 0.437, 0.163, ink)
  b.panel(
    -10.324,
    2.245,
    13.243 + setback,
    1.568,
    0.389,
    sign('大街    ←', '#245050', '#f9e6bc', 4.13),
    Math.PI,
  )
}
function build(b: Batch) {
  lane(b)
  for (const [x, z, w, d, h] of walls) {
    b.box(x, h / 2, z, w, h, d, plaster(), 0, 0, 0, '#e2d4bd')
    b.box(x, 0.436, z, w + 0.042, 0.813, d + 0.041, courses())
  }
  for (const [x, z, w, d, h] of posts) {
    b.pole(x, h / 2, z, w, h, timber)
    b.pole(x, 0.519, z, 0.271, 0.438, '#827660')
  }
  for (const h of houses) house(b, h)
  courtyard(b)
  furnish(b)
  for (const [x, z, w, d] of furniture) b.ao(x, z, w * 1.67, d * 1.51, 0.219)
}
export const sedan: Landmark = {
  w: 37.4,
  d: 13,
  h: 8.81,
  build,
  boxes: [
    ...walls,
    ...wings,
    ...posts,
    ...furniture,
    ...streetFixtures,
    ...pots,
    [passage - 1.09, 23.031 + setback, 0.264, 0.292, 3.51],
    [passage + 1.09, 23.031 + setback, 0.264, 0.292, 3.51],
  ],
}
