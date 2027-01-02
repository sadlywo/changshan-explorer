import * as T from 'three'
import type { Batch } from '../world/batch'
import { sign } from '../world/materials'
import { type LocalBox, rail, lantern } from './landmarkShapes'
import { finishes } from './heritageMaterials'
import { plaster } from './facadeAtlas'

const wood = '#663924',
  ink = '#3e2719',
  brass = '#c09355',
  pine = '#95623e',
  stone = '#998575'
const sides = [-1, 1]
const bed: LocalBox = [5.554, -1.998, 2.921, 1.804, 2.52]
const chest: LocalBox = [3.308, 2.711, 1.317, 0.879, 0.921]
const wash: LocalBox = [6.676, 2.399, 0.868, 0.77, 1.524]
const stool: LocalBox = [5.821, 1.92, 0.554, 0.538, 0.642]
const shelves: LocalBox = [-6.71, 0.171, 1.024, 5.373, 2.778]
const bales: LocalBox = [-4.417, -2.244, 2.931, 1.185, 1.751]
const cart: LocalBox = [-4.151, 2.165, 2.824, 1.249, 1.574]
export const lodgingBoxes: LocalBox[] = [bed, chest, wash, stool, shelves, bales, cart]
for (const s of sides) {
  for (const q of sides) {
    lodgingBoxes.push(
      [s * 4.794, 0.154 + q * 3.231, 5.197, 0.249, 3.546],
      [s * 2.327, 0.154 + q * 2.113, 0.224, 2.348, 3.5],
    )
  }
}
const clasp = new T.TorusGeometry(0.5, 0.058, 6, 20)
const bowl = new T.LatheGeometry(
  [
    [0, 0],
    [0.281, 0],
    [0.432, 0.196],
    [0.5, 0.394],
    [0.465, 0.407],
    [0.415, 0.279],
    [0.361, 0.13],
    [0.164, 0.064],
    [0, 0.06],
  ].map(([u, y]) => new T.Vector2(u, y)),
  24,
)
const bundle = new T.SphereGeometry(0.5, 10, 7)
const awning = new T.MeshStandardMaterial({
  color: '#d8c4a0',
  transparent: true,
  opacity: 0.77,
  side: T.DoubleSide,
  roughness: 0.93,
})
// Hook rail and woven rain hat, fastened to the plaster wall above the luggage.
const hat = new T.LatheGeometry(
  [
    [0, 0.171],
    [0.071, 0.154],
    [0.221, 0.052],
    [0.356, -0.007],
    [0.36, -0.022],
    [0.22, 0.026],
    [0.05, 0.132],
    [0, 0.137],
  ].map(([x, y]) => new T.Vector2(x, y)),
  32,
)
function travelKit(b: Batch) {
  const { wood: timber } = finishes()
  b.box(7.18, 0.327, 0.137, 0.093, 0.254, 6.1, wood)
  b.box(7.161, 0.476, 0.137, 0.117, 0.045, 6.1, pine)
  b.box(7.181, 1.986, 0.691, 0.095, 0.14, 1.962, timber)
  for (let i = -2; i <= 2; ++i) {
    const v = 0.691 + i * 0.413
    b.pole(7.074, 1.979, v, 0.042, 0.163, pine, 0, Math.PI / 2)
    b.sphere(6.996, 1.979, v, 0.048, 0.066, 0.066, brass)
  }
  const z = 0.279
  for (const s of sides) rail(b, [7.046, 1.981, z], [7.124, 1.678, z + s * 0.157], 0.012, ink)
  b.add(hat, 7.127, 1.491, z, 1, 1, 1, '#c0904d', 0, 0, Math.PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    rail(
      b,
      [6.974, 1.491 + 0.07 * Math.sin(a), z + 0.07 * Math.cos(a)],
      [7.135, 1.491 + 0.354 * Math.sin(a), z + 0.354 * Math.cos(a)],
      0.009,
      '#9a6b36',
    )
  }
  for (const [u, d] of [
    [7.14, 0.71],
    [7.073, 0.441],
    [6.975, 0.15],
  ])
    b.add(clasp, u, 1.491, z, d, d, 0.085, '#81542d', 0, Math.PI / 2)
  // A folded indigo cloth hangs from two adjacent pegs.
  for (let i = 0; i < 9; i++) {
    const v = 0.889 + i * 0.05
    b.box(7.079 + (i % 2) * 0.019, 1.497, v, 0.082, 1.025, 0.063, i % 2 ? '#354459' : '#425268')
    for (const y of [1.023, 1.071]) b.box(7.028 + (i % 2) * 0.019, y, v, 0.018, 0.013, 0.059, '#b8c2ae')
  }
  // Rush mat, with a bound edge and woven bands.
  b.box(5.356, 0.22, -0.49, 2.292, 0.022, 0.905, '#776042')
  for (let i = 0; i < 29; i++)
    b.box(5.356, 0.232, -0.49 + 0.029 * (i - 14), 2.229, 0.007, 0.028, i % 3 ? '#b39261' : '#ad8959')
  for (const s of sides)
    for (const t of [0.948, 1.037, 1.096])
      b.box(5.356 + s * t, 0.238, -0.49, 0.025, 0.008, 0.884, '#574235')
}

function guest(b: Batch) {
  travelKit(b)
  const { wood: timber, lattice } = finishes()
  const [x, z, w, d] = bed
  b.box(x, 0.612, z, w, 0.23, d, wood)
  b.box(x, 0.767, z, w - 0.161, 0.147, d - 0.188, '#d1be9b')
  for (const s of sides) {
    const u = x + s * (w / 2 - 0.084)
    b.box(u, 1.013, z, 0.099, 0.682, d, ink)
    for (const k of sides) {
      const v = z + k * (d / 2 - 0.079)
      b.pole(u, 1.399, v, 0.123, 2.406, timber)
      b.pole(u, 2.409, v, 0.168, 0.136, brass)
      b.pole(u, 0.311, v, 0.186, 0.236, ink)
      b.box(x, 2.445, v, w, 0.141, 0.089, timber)
    }
    b.box(u, 2.428, z, 0.093, 0.148, d, timber)
    b.box(u, 1.997, z, 0.092, 0.635, d, lattice)
    b.box(x + s * 0.592, 0.889, z - d * 0.394, 1.362, 0.281, 0.136, timber)
    for (let j = 0; j < 6; j++) {
      const xx = u - s * (0.048 + j * 0.071)
      b.box(xx, 1.679, z + 0.743 + (j % 2) * 0.033, 0.092, 1.592, 0.079, awning, 0, 0, s * 0.006)
    }
    b.box(u - s * 0.219, 1.436, z + 0.794, 0.452, 0.079, 0.118, '#835233')
  }
  b.box(x, 2.526, z, w + 0.171, 0.094, d + 0.158, pine)
  b.box(x, 2.319, z + 0.881, w - 0.047, 0.124, 0.059, '#704530')
  for (let k = 0; k < 13; k++)
    b.box(x + (k - 6) * 0.216, 2.247, z + 0.88, 0.084, 0.121, 0.065, ink, 0, 0, 0.785)
  b.box(x, 1.575, z - 0.777, w - 0.182, 1.654, 0.081, '#ab946f')
  b.add(bundle, x + 0.928, 0.944, z, 0.481, 0.229, 1.075, '#d5c5a6')
  for (let k = 0; k < 3; k++) {
    b.box(x - 0.534, 0.896 + k * 0.101, z, 0.988, 0.106, 1.202, k % 2 ? '#768787' : '#445960')
    b.pole(x - 0.041, 0.896 + k * 0.101, z, 0.105, 1.202, '#556562', Math.PI / 2)
  }
  for (const v of [-0.343, 0.343]) b.box(x - 0.53, 1.152, z + v, 0.97, 0.009, 0.032, '#bec4a2')
  const [cx, cz, cw, cd] = chest
  b.box(cx, 0.558, cz, cw, 0.597, cd, timber)
  b.box(cx, 0.897, cz, cw + 0.057, 0.098, cd + 0.048, wood)
  for (const s of sides) b.box(cx + s * 0.474, 0.578, cz, 0.056, 0.754, cd + 0.069, ink)
  b.box(cx, 0.712, cz - 0.449, 0.169, 0.222, 0.046, brass)
  b.add(clasp, cx, 0.689, cz - 0.492, 0.094, 0.13, 0.114, ink)
  b.add(bundle, cx, 0.991, cz, 0.81, 0.242, 0.579, '#565b65')
  b.box(cx, 1.094, cz, 0.094, 0.057, 0.463, '#bba783')
  const [wx, wz] = wash
  for (const s of sides) {
    for (const t of sides) b.box(wx + s * 0.328, 0.561, wz + t * 0.284, 0.052, 0.715, 0.052, wood)
    b.box(wx + s * 0.328, 1.237, wz + 0.284, 0.059, 0.878, 0.059, pine)
    b.box(wx + s * 0.328, 0.414, wz, 0.059, 0.061, 0.613, ink)
  }
  b.box(wx, 1.664, wz + 0.289, 0.786, 0.051, 0.059, wood)
  b.box(wx + 0.021, 1.476, wz + 0.259, 0.326, 0.424, 0.069, '#e6d9b7')
  b.box(wx, 0.878, wz, 0.799, 0.073, 0.717, timber)
  b.add(bowl, wx, 0.921, wz, 0.576, 0.491, 0.576, '#ad8140')
  b.pole(wx, 1.05, wz, 0.468, 0.013, '#78918e')
  for (const s of sides)
    for (const t of sides)
      b.box(stool[0] + s * 0.196, 0.405, stool[1] + t * 0.18, 0.077, 0.437, 0.077, ink)
  b.box(stool[0], 0.638, stool[1], 0.565, 0.064, 0.523, wood)
}
function warehouse(b: Batch) {
  const { wood: grain } = finishes()
  const [x, z, w, d] = shelves
  for (const k of [-1, 0, 1])
    for (const s of sides)
      b.box(x + s * 0.426, 1.528, z + k * (d / 2 - 0.064), 0.081, 2.675, 0.097, wood)
  for (let j = 0; j < 4; j++) {
    const y = 0.384 + j * 0.797
    b.box(x, y, z, w, 0.086, d, grain)
    if (j === 3) break
    for (let i = 0; i < 6; i++) {
      const v = z + (i - 2.5) * 0.852
      const h = 0.469 + ((i * 5 + j * 3) % 3) * 0.072
      b.box(x, y + 0.043 + h / 2, v, 0.798, h, 0.726, (j + i) % 2 ? '#b0875d' : '#987148')
      for (const s of sides) {
        b.box(x, y + 0.046 + h / 2, v + s * 0.214, 0.828, h + 0.012, 0.041, ink)
        b.box(x, y + 0.046 + h / 2 + s * (h / 2 - 0.043), v, 0.86, 0.056, 0.766, pine)
      }
      b.panel(
        x + 0.427,
        y + 0.041 + h / 2,
        v,
        0.175,
        0.216,
        sign((i + j) % 2 ? '茶' : '貨', '#d8c096', '#472818', 0.87),
        Math.PI / 2,
      )
    }
  }
  const [bx, bz] = bales
  b.box(bx, 0.317, bz, 2.938, 0.21, 1.216, grain)
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 3 - layer; i++) {
      const u = bx + (i - 1 + layer * 0.5) * 0.918,
        y = 0.64 + layer * 0.406
      b.add(bundle, u, y, bz, 1.085, 0.558, 1.286, ['#bdaf86', '#876c50', '#c5b189'][i])
      for (const s of sides)
        b.add(clasp, u + s * 0.206, y, bz, 0.949, 0.492, 0.031, '#655032', 0, Math.PI / 2)
    }
  const [cx, cz] = cart
  for (const s of sides) {
    const v = cz + s * 0.518
    b.add(clasp, cx - 0.43, 0.719, v, 0.998, 0.998, 0.795, ink)
    b.pole(cx - 0.43, 0.719, v, 0.159, 0.199, wood, Math.PI / 2)
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 5
      b.box(cx - 0.43, 0.719, v, 0.968, 0.047, 0.066, pine, 0, 0, a)
    }
    rail(b, [cx + 0.286, 0.86, cz + s * 0.357], [cx + 1.421, 1.385, cz + s * 0.396], 0.077, pine)
    b.box(cx + 0.323, 0.537, cz + s * 0.357, 0.085, 0.651, 0.086, wood)
  }
  b.box(cx - 0.368, 0.839, cz, 1.64, 0.128, 0.898, grain)
  for (let i = 0; i < 5; i++) {
    const y = 0.981 + i * 0.144
    b.box(
      cx - 0.419,
      y,
      cz,
      1.179,
      0.135,
      0.771,
      ['#506975', '#823d2f', '#aa895f', '#6c7c63', '#554960'][i],
    )
  }
  for (const s of sides) b.box(cx - 0.419 + s * 0.347, 1.272, cz, 0.042, 0.751, 0.794, '#cfb278')
}
export function merchantRooms(b: Batch) {
  const { wood: grain, lattice } = finishes()
  for (const s of sides) {
    const yaw = (-s * Math.PI) / 2
    const x = s * 4.814
    b.box(x, 3.391, 0.156, 5.22, 0.171, 6.778, grain)
    for (let j = 0; j < 11; j++) b.box(x, 3.267, 0.154 + (j - 5) * 0.597, 4.99, 0.13, 0.101, wood)
    b.box(s * 7.326, 1.8, 0.144, 0.218, 3.29, 6.798, plaster(), 0, 0, 0, '#d9c8ae')
    for (const k of sides) {
      b.box(x, 1.85, 0.154 + k * 3.181, 5.107, 3.289, 0.191, ink)
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * 1.15,
          v = 0.154 + k * 3.04
        b.box(u, 1.712, v, 1.09, 2.931, 0.071, grain)
        b.panel(u, 1.944, v - k * 0.05, 1.001, 1.684, lattice, k > 0 ? Math.PI : 0)
      }
      const edge = 0.154 + k * 0.995
      b.box(s * 2.319, 1.642, edge, 0.201, 2.952, 0.154, wood)
      b.panel(s * 2.405, 1.778, edge + k * 1.063, 1.948, 1.575, lattice, -yaw, 0)
    }
    b.box(s * 2.315, 3.028, 0.154, 0.215, 0.591, 2.143, ink)
    b.panel(
      s * 2.189,
      3.026,
      0.154,
      1.133,
      0.432,
      sign(s > 0 ? '客 房' : '货 仓', '#412920', '#f6dea5', 2.62),
      yaw,
    )
    b.box(s * 2.322, 0.216, 0.154, 0.308, 0.03, 1.894, stone)
    b.ao(x, 0.15, 6.417, 8.466, 0.205)
    lantern(b, s * 4.376, 2.738, 0.36, 0.396, s > 0 ? '#c16b3e' : '#dfb882')
  }
  for (const [u, v, w, d] of [bed, chest, wash, stool, shelves, bales, cart])
    b.ao(u, v, w * 1.54, d * 1.54, 0.213)
  guest(b)
  warehouse(b)
}
