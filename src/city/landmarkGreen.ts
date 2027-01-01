import { arcade, arcadeBoxes } from './wenfengArcade'
import { post, square } from './wenfengPlaza'
import type { Batch } from '../world/batch'
import { grass, leaves, light, parkTile, rng, tile } from '../world/materials'
import { rail, skin, stone, surface, tau } from './landmarkShapes'
import type { Landmark, LocalBox } from './landmarkShapes'

export function tree(b: Batch, x: number, z: number, h: number, seed: number) {
  const r = rng(seed)
  b.pole(x, h * 0.292, z, 0.336, h * 0.587, '#665342')
  b.pole(x, 0.776, z, 0.342, 1.246, '#e2e0d8')
  b.ao(x, z, h * 0.71, h * 0.71, 0.17)
  for (let j = 0; j < 5; j++) {
    const a = 2.388 * j,
      px = x + Math.cos(a) * h * 0.177,
      pz = z + Math.sin(a) * h * 0.177
    const y = h * (0.655 + 0.197 * r())
    rail(b, [x, h * 0.351, z], [px, y, pz], 0.139, '#6d5b4b')
    const size = h * (0.301 + r() * 0.077)
    b.sphere(px, y, pz, size * 0.85, size * 0.82, size * 0.85, j % 2 ? '#4e6739' : '#5e753a')
    for (let i = 0; i < 11; i++) {
      const u = i * 2.399
      b.panel(
        px + Math.sin(u) * size * 0.46,
        y + (r() - 0.44) * size * 0.81,
        pz + Math.cos(u) * size * 0.46,
        size * 0.836,
        size * 0.693,
        leaves,
        u,
        (r() - 0.5) * 2,
        i % 3 === 0 ? '#587a42' : i % 3 === 1 ? '#7a984c' : '#617b36',
      )
    }
  }
}

function lamp(b: Batch, x: number, z: number) {
  b.pole(x, 2.674, z, 0.139, 5.24, '#3a4241')
  b.pole(x, 0.541, z, 0.244, 0.971, '#4a504d')
  b.box(x, 5.352, z, 1.122, 0.094, 0.093, '#383e3b')
  for (const s of [-1, 1]) {
    b.box(x + 0.39 * s, 5.596, z, 0.496, 0.425, 0.166, '#383e3b', 0.3)
    b.box(x + 0.39 * s, 5.584, z + 0.088, 0.426, 0.35, 0.016, light, 0.3)
  }
}

function bench(b: Batch, x: number, z: number) {
  for (let i = 0; i < 5; i++) b.box(x, 0.559, z + (2 - i) * 0.122, 2.062, 0.066, 0.111, '#a26539')
  for (const s of [-1, 1]) b.box(x + 0.73 * s, 0.332, z, 0.099, 0.46, 0.48, '#434848')
  for (let i = 0; i < 3; i++)
    b.box(x, 0.731 + i * 0.124, z - 0.333 - 0.014 * i, 2.062, 0.105, 0.065, '#905837')
}

function bed(b: Batch, x: number, z: number, w: number, d: number) {
  b.box(x, 0.274, z, w, 0.287, d, stone)
  if (d > 4) {
    b.box(x, 0.509, z, w - 0.21, 0.206, d - 0.21, '#536634')
    const r = rng(x * 411 + z)
    for (let j = 0; j < 14; j++) {
      const u = x + Math.sin(j * 2.39) * 2.58,
        v = z + Math.cos(j * 2.39) * 1.58
      const size = 1.16 + 0.497 * r(),
        col = j % 3 ? '#65713b' : '#854337'
      b.sphere(u, 0.709, v, size, 0.597, size * 0.817, col)
      for (let k = 0; k < 7; k++) {
        const t = k * 2.39
        b.panel(
          u + Math.cos(t) * 0.44,
          0.925 + r() * 0.142,
          v + Math.sin(t) * 0.391,
          0.761,
          0.469,
          leaves,
          t,
          (r() - 0.5) * 2.265,
          k % 4 ? col : '#886133',
        )
      }
    }
    return
  }
  b.box(x, 0.548, z, w - 0.21, 0.311, d - 0.21, '#764037')
  for (let i = 0; i < w; i += 0.57) {
    const c = i % 1 < 0.5 ? '#7d4538' : '#974f3c'
    b.sphere(x - w * 0.5 + i + 0.3, 0.626, z, 0.821, 0.514, d * 0.87, c)
    for (const s of [-1, 1])
      b.panel(
        x - w * 0.5 + i + 0.36,
        0.773,
        z + s * d * 0.361,
        0.843,
        0.458,
        leaves,
        Math.sin(i),
        s * 0.46,
        c,
      )
  }
}

const squareBoxes: LocalBox[] = [
  ...arcadeBoxes,
  [0, -12.4, 5.46, 4.33, 9.37],
  [0, -18.96, 9.32, 8.91, 1.43],
]
const columns = [
  [4.05, -14.1, 2.41],
  [8.98, -13.9, 1.73],
  [13.09, -11.83, 5.31],
  [16.39, -9.03, 2.21],
  [18.19, -10.44, 1.25],
]
for (const s of [-1, 1]) {
  for (const j of [-1, 1])
    squareBoxes.push([s * (j > 0 ? 23.05 : 20.1), 15.61 * j, j > 0 ? 5.72 : 7.38, 4.76, 7.2])
  for (let j = -1; j <= 1; j++) squareBoxes.push([s * 21.859, j * 8.5, 0.299, 0.299, 5.61])
  for (const [x, z, h] of columns) squareBoxes.push([s * x, z, 1.215, 1.215, h + 0.879])
  squareBoxes.push([s * 13.87, -7.06, 2.047, 0.629, 1.08])
  squareBoxes.push([s * 19.768, -5.48, 2.047, 0.629, 1.08])
  squareBoxes.push([s * 10.02, -18.96, 10.41, 3.456, 6.65], [s * 24.41, 0.24, 2.624, 21.43, 6.84])
  squareBoxes.push([s * 16.668, 20.748, 12.167, 2.674, 1.12])
}

// Keep the centre free for dancing and walking. Stone seats, clipped shrubs
// and a recessed row of trees soften the perimeter visible from the path.
function border(b: Batch, s: number) {
  const foliage = rng(31 + s)
  const hedge = (x: number, z: number, w: number, d: number) => {
    b.box(x, 0.302, z, w, 0.324, d, '#817b71')
    b.box(x, 0.497, z, w + 0.074, 0.092, d + 0.074, '#c4bcab')
    b.box(x, 0.598, z, w - 0.38, 0.214, d - 0.37, '#617440')
    for (let j = 0; j < Math.max(w, d); j += 0.84) {
      const px = x + (w > d ? j - w / 2 + 0.49 : 0)
      const pz = z + (d > w ? j - d / 2 + 0.52 : 0)
      b.sphere(
        px,
        0.664 + foliage() * 0.163,
        pz,
        w > d ? 1.682 : w - 0.413,
        0.628,
        w > d ? d - 0.415 : 1.663,
        foliage() > 0.46 ? '#60793d' : '#526a38',
      )
      for (let n = 0; n < 5; n++) {
        b.panel(
          px + (foliage() - 0.5) * (w > d ? 1.41 : w - 0.581),
          0.91 + foliage() * 0.197,
          pz + (foliage() - 0.5) * (w > d ? d - 0.603 : 1.39),
          0.948,
          0.603,
          leaves,
          foliage() * tau,
          foliage() * 2.01,
          n % 3 ? '#6a833e' : '#536b33',
        )
      }
    }
  }
  hedge(s * 10.02, -18.96, 10.41, 3.456)
  hedge(s * 24.41, 0.24, 2.624, 21.43)
  hedge(s * 16.668, 20.861, 12.167, 2.439)
  for (const j of [-1, 1]) tree(b, s * (11.936 + 1.982 * j), -18.423, 6.08 + 0.428 * j, j * 515 + s)
  for (let i = -1; i <= 1; i++) {
    tree(b, s * 23.84, 0.297 + i * 7.234, 5.919 + 0.46 * Math.cos(i * 3), 311 * i + s)
    const x = s * (16.683 + i * 3.793)
    for (let j = 0; j < 4; j++) b.box(x, 0.578, 19.608 + 0.106 * j, 3.416, 0.089, 0.081, '#936640')
    for (const d of [-1, 1]) b.box(x + d * 1.185, 0.371, 19.711, 0.11, 0.446, 0.412, '#484e49')
  }
  for (let i = 0; i < 19; i++) {
    const x = s * (11.184 + i * 0.608)
    b.panel(
      x,
      0.997,
      20.054,
      0.981,
      0.559,
      leaves,
      (foliage() - 0.5) * 0.74,
      0.236,
      i % 4 ? '#a2463c' : '#d49045',
    )
  }
}
export const wenfeng: Landmark = {
  w: 54,
  d: 48,
  h: 11,
  boxes: squareBoxes,
  build(b) {
    b.ground(0, 0.137, 0, 53.968, 47.93, tile, 7.8)
    for (let i = -4; i <= 4; i++) b.ground(i * 5.8, 0.139, 0, 0.053, 47.7, '#9c9280')
    for (let i = -3; i <= 3; i++) b.ground(0, 0.14, i * 5.8, 53.9, 0.05, '#968f80')
    square(b)
    arcade(b)
    for (const s of [-1, 1]) {
      border(b, s)
      for (const j of [-1, 1]) {
        const x = s * (j > 0 ? 23.05 : 20.1),
          z = j * 15.61
        bed(b, x, z, j > 0 ? 5.72 : 7.378, 4.74)
        tree(b, x, z, 7.74, j === s ? 4 : 6)
      }
      for (let j = -1; j <= 1; j++) lamp(b, s * 21.859, j * 8.5)
      for (const [x, z, h] of columns) post(b, s * x, z, h, h > 3)
      bench(b, s * 13.87, -7.06)
      bench(b, s * 19.768, -5.48)
    }
  },
}

const parkBoxes: LocalBox[] = []
for (const s of [-1, 1]) {
  for (const j of [-1, 1]) parkBoxes.push([s * 6.624, j * 10.92, 6.071, 1.551, 0.71])
  for (let j = -2; j <= 2; j++)
    parkBoxes.push([s * (13.51 + Math.cos(j * 1.76) * 1.689), j * 5.93, 0.462, 0.462, 6.4])
  for (const j of [-1, 1]) parkBoxes.push([7.79 * s, j * 7.011, 0.19, 0.19, 5.56])
  parkBoxes.push([s * 5.144, -6.476, 2.184, 0.762, 0.98], [s * 11.512, 14.901, 13.433, 0.098, 0.832])
}
export const park: Landmark = {
  w: 40,
  d: 32,
  h: 9,
  boxes: parkBoxes,
  build(b) {
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 4; j++) b.ground(i * 7.98, 0.133, (j - 1.5) * 7.98, 7.98, 7.98, grass)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) b.ground(sx * 4.396, 0.139, sz * 4.481, 8.802, 8.966, parkTile)
    b.ground(0, 0.141, 0.124, 5.391, 31.241, '#d4c6af')
    b.ground(0, 0.145, 0, 1.298, 31.748, '#b78f79')
    const path = surface('park-walk', 80, 1, (u, t) => [
      (16.34 - t * 1.921) * Math.sin(u * tau),
      0,
      (11.739 - t * 1.865) * Math.cos(u * tau),
    ])
    skin(b, path, [0, 0.14, 0], [1, 1, 1], '#b3b5ac')
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        bed(b, s * 6.624, j * 10.92, 6.071, 1.551)
        lamp(b, s * 7.79, j * 7.011)
      }
      for (let j = -2; j <= 2; j++)
        tree(b, s * (13.51 + Math.cos(j * 1.76) * 1.689), j * 5.93, 6.5 + j * 0.452, j * 9397 + s)
      bench(b, s * 5.144, -6.476)
      for (const y of [0.291, 0.707]) b.box(s * 11.512, y, 14.901, 13.433, 0.046, 0.056, '#294939')
      for (let j = 0; j < 48; j++) {
        const h = 0.718 + 0.083 * Math.cos(j * 1.335)
        b.pole(s * (4.798 + j * 0.283), 0.148 + h * 0.5, 14.901, 0.045, h, '#315240')
      }
    }
  },
}
