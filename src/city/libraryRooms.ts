import * as T from 'three'
import { litShelf, pothos } from './libraryStacks'
import type { Batch } from '../world/batch'
import { canvas, light, sign, rng } from '../world/materials'
import type { LocalBox } from './landmarkShapes'
import { libraryDeck as deck, wingAxis, wingLength, wingDepth } from './libraryFloor'

type Turned = [...LocalBox, number]
type Use = 'shelf' | 'desk' | 'chair' | 'table' | 'case' | 'pier' | 'catalog'
type Item = [Use, ...Turned]
const q = Math.SQRT1_2,
  pi = Math.PI,
  turn = pi / 4
const wood = '#855f42',
  edge = '#b18d60',
  dark = '#463b32',
  white = '#efe3c8',
  green = '#36665f',
  metal = '#555d5b'
const covers = ['#c17842', '#985443', '#d1b876', '#65818a', '#56674d', '#c8b89f', '#596176']
function wing(u: number, t: number, w: number, d: number, h: number, a = 0): Turned {
  return [-(u + t) * q, wingAxis + (u - t) * q, w, d, h, turn + a]
}
const items: Item[] = [
  ['desk', 2.493, -6.663, 1.003, 4.074, 1.131, 0],
  ['catalog', 3.779, -12.539, 0.581, 4.701, 1.853, 0],
  ['case', -2.937, -14.82, 1.947, 0.81, 1.183, 0],
  ['case', 1.423, -14.82, 2.851, 0.81, 1.183, 0],
  ['pier', -4.307, -6.352, 0.457, 0.462, 4.52, 0],
  ['pier', -4.307, -11.233, 0.457, 0.462, 4.52, 0],
]
for (const u of [10.182, 15.634, 20.682]) {
  items.push(['table', ...wing(u, 2.465, 3.074, 1.109, 0.963)])
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      items.push([
        'chair',
        ...wing(u + s * 0.817, 2.465 + k * 0.982, 0.604, 0.623, 1.232, k === 1 ? 0 : pi),
      ])
}
for (const u of [6.621, 10.373, 14.125, 17.877, 21.629]) {
  items.push(['shelf', ...wing(u, 9.087, 3.526, 0.544, 2.692)])
}
for (const u of [7.913, 13.242, 18.722]) {
  items.push(['shelf', ...wing(u, 6.661, 3.061, 0.681, 1.892)])
}
// The rear pier marks the intersection of the left wing and the lobby.
// Carry the lobby wall all the way to the pier, including the short length
// previously hidden behind the solid upper floor. Mesh and barriers agree.
const rear = -16.96
const pierJoin = wingAxis - 4.34 + 0.081
const outerJoin = wingAxis - 5.875 + 0.08
const shell: LocalBox[] = [
  [0, -16.812, 11.75, 0.296, 24],
  [4.418, -11.219, 0.267, 11.192, 24],
  [4.418, -1.832, 0.267, 1.668, 4.47],
  [-4.334, (rear + pierJoin) / 2, 0.264, pierJoin - rear, 24],
  [-4.333, -1.82, 0.22, 1.69, 4.47],
  [-5.107, (rear + outerJoin) / 2, 1.535, outerJoin - rear, 24],
  [5.107, (rear + outerJoin) / 2, 1.535, outerJoin - rear, 24],
]
export const walls: LocalBox[] = [...shell, [-2.938, 0.275, 1.165, 0.751, 1.612]]
// The archives remain closed. Close the two short returns where their
// diagonal rear wall meets the central block, leaving no invisible wall.
const archiveReturn: Turned[] = [
  [
    q * (3.092 + wingDepth - 0.124),
    wingAxis + q * (3.092 - wingDepth + 0.124),
    6.184,
    0.248,
    24,
    -turn,
  ],
  [q * (0.099 + 7.84), wingAxis + q * (0.099 - 7.84), 0.198, 3.6, 24, -turn],
]
export const angled: Turned[] = [
  wing((wingLength + 6.136) / 2, 0.104, wingLength - 6.136, 0.217, 24),
  wing(wingLength - 0.141, wingDepth / 2, 0.282, wingDepth, 24),
  wing(wingLength / 2, wingDepth - 0.124, wingLength, 0.248, 24),
  wing(0, 7.848, 0.198, 3.614, 24),
  ...archiveReturn,
  ...items.map(([, ...box]) => box),
]
for (const s of [-1, 1]) {
  walls.push([s * 2.924, -1.018, 2.848, 0.209, 4.47], [s * 1.567, -1.612, 0.131, 1.283, 3.164])
}
const books = canvas(1024, 512, (g) => {
  const r = rng(672)
  g.fillStyle = '#342f28'
  g.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 6; i++) {
    const base = 84 * (i + 1)
    for (let x = 0; x < 1020;) {
      const w = 6 + 13 * r(),
        h = 48 + 31 * r()
      g.fillStyle = covers[Math.floor(r() * covers.length)]
      g.fillRect(x, base - h, w, h)
      g.fillStyle = '#f3ead1'
      g.fillRect(x + 1, base - 13, w - 2, 6)
      g.fillStyle = '#403a3480'
      g.fillRect(x + 2, base - 12, w - 4, 2)
      for (let j = 0; j < 5; j++) g.fillRect(x + w * 0.31, base - h + 6 + j * 4, w * 0.37, 2)
      x += w + 1
    }
    g.fillStyle = '#936948'
    g.fillRect(0, base - 1, 1024, 6)
  }
})
const print = new T.MeshStandardMaterial({ map: books, roughness: 0.91 })
function stack(b: Batch, w: number, d: number, h: number, index: number) {
  const ht = h - deck
  b.box(0, ht / 2, 0, w, ht, d - 0.124, dark)
  for (const s of [-1, 1]) {
    b.panel(0, ht * 0.513, s * (d / 2 - 0.046), w - 0.103, ht - 0.129, print, s === 1 ? 0 : pi)
    b.box(s * (w * 0.5 - 0.038), ht * 0.5, 0, 0.079, ht, d, wood)
    b.box(s * w * 0.16, ht * 0.5, 0, 0.052, ht, d, edge)
    b.box(s * (w * 0.5 - 0.033), ht * 0.7, 0, 0.089, 0.32, d * 0.753, green)
  }
  for (let j = 0; j <= 6; j++) b.box(0, 0.077 + ((ht - 0.124) * j) / 6, 0, w, 0.048, d, wood)
  b.box(0, ht - 0.013, 0, w + 0.036, 0.048, d + 0.011, edge)
  if (h > 2) {
    const text = ['地方文献', '历史地理', '文学', '自然科学', '艺术'][index % 5]
    b.panel(0, ht + 0.206, 0.085, 1.689, 0.344, sign(text, '#305f58', '#efe4c4', 4.85))
    b.box(0, ht + 0.206, 0.049, 1.723, 0.376, 0.058, wood)
    for (const x of [-0.63, 0.63]) b.pole(x, ht + 0.068, 0.05, 0.034, 0.146, metal)
  }
}
function support(b: Batch, w: number, d: number, h: number) {
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.box((w / 2 - 0.062) * i, h / 2, (d / 2 - 0.061) * j, 0.063, h, 0.063, wood)
  b.box(0, h - 0.039, 0, w, 0.078, d, edge)
  b.box(0, h - 0.104, 0, w - 0.093, 0.095, d - 0.073, wood)
}
export function chair(b: Batch, w: number, d: number) {
  support(b, w, d, 0.464)
  for (const s of [-1, 1])
    b.box(s * (w * 0.5 - 0.062), 0.711, -d * 0.5 + 0.061, 0.059, 0.577, 0.069, wood)
  b.box(0, 0.887, -d * 0.5 + 0.061, w, 0.253, 0.081, wood)
  b.box(0, 0.474, 0.016, w - 0.064, 0.047, d - 0.113, green)
}
export function volume(b: Batch, x: number, y: number, z: number, i: number) {
  b.box(x, y + 0.027, z, 0.228, 0.041, 0.322, '#eee0bd')
  b.box(x - 0.116, y + 0.03, z, 0.017, 0.049, 0.333, covers[i % 7])
  b.box(x, y + 0.05, z, 0.249, 0.012, 0.334, covers[i % 7])
  b.box(x, y + 0.058, z - 0.044, 0.155, 0.007, 0.056, white)
}
export function study(b: Batch, w: number, d: number) {
  support(b, w, d, 0.785)
  for (const x of [-1.09, 1.09]) {
    b.pole(x, 0.825, 0, 0.207, 0.053, green)
    b.pole(x, 1.054, 0, 0.023, 0.512, '#b78c51')
    b.sphere(x, 1.293, 0, 0.486, 0.166, 0.225, green)
    b.box(x, 1.25, 0, 0.387, 0.026, 0.185, light)
  }
  pothos(b, 0, 0.792, 0, 0.23)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) volume(b, 0.199 * s, 0.79 + i * 0.056, s * 0.257, i + (s > 0 ? 1 : 3))
    for (const k of [-1, 1]) {
      const x = -0.718 * s + 0.101 * k
      b.box(x, 0.823, s * 0.287, 0.207, 0.017, 0.292, white, 0, 0, 0.112 * k)
      for (let j = -3; j <= 3; j++)
        b.box(x, 0.834, 0.285 * s + j * 0.031, 0.152, 0.004, 0.004, '#867d6b', 0, 0, 0.112 * k)
    }
  }
}

function counter(b: Batch, w: number, d: number) {
  b.box(0, 0.439, 0, w, 0.88, d, wood)
  b.box(0, 0.917, 0, w + 0.054, 0.085, d + 0.066, edge)
  b.box(-0.52, 0.531, 0, 0.058, 0.617, d - 0.206, green)
  b.panel(-0.558, 0.553, 0, 1.751, 0.435, sign('借还服务', '#35625a', '#f4e8c9', 4.1), -pi / 2)
  for (const z of [-1.145, 0.79]) {
    b.box(0, 1.025, z, 0.255, 0.112, 0.276, metal)
    b.box(0, 1.187, z, 0.056, 0.31, 0.075, metal)
    b.box(0, 1.381, z, 0.071, 0.358, 0.553, dark)
    b.box(0.157, 0.984, z, 0.149, 0.037, 0.451, metal)
  }
  for (let i = 0; i < 6; i++) volume(b, -0.21, 0.965 + i * 0.055, -0.146, i)
}
function exhibit(b: Batch, w: number, d: number) {
  b.box(0, 0.398, 0, w, 0.785, d, wood)
  b.box(0, 0.795, 0, w + 0.022, 0.038, d + 0.023, green)
  for (let i = 0; i < 5; i++) volume(b, w * (i - 2) * 0.175, 0.822, 0, i + 1)
  for (const s of [-1, 1]) {
    b.box(0, 1.02, d * 0.482 * s, w, 0.037, 0.036, edge)
    for (const k of [-1, 1]) b.box(w * 0.485 * k, 0.916, d * 0.482 * s, 0.036, 0.222, 0.036, edge)
    b.box(w * 0.485 * s, 1.02, 0, 0.036, 0.037, d, edge)
  }
}
const flooring = new T.MeshStandardMaterial({
  map: canvas(512, 512, (g) => {
    g.fillStyle = '#97765b'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 28; i++)
      for (let j = -1; j < 3; j++) {
        g.fillStyle = ['#ccac83', '#d8b888', '#cfaf86', '#c49f7e'][(i * 3 + j + 1) % 4]
        g.fillRect((i * 512) / 28, j * 191 + ((i * 83) % 191), 17.5, 190)
      }
  }),
  roughness: 0.83,
})
export function libraryRooms(b: Batch, wall: T.Material) {
  const base = b.parent.clone()
  for (const s of [-1, 1]) b.box(4.084 * s, 2.166, -1.023, 0.45, 4.208, 0.161, wall)
  b.ground(0, deck, -8.96, 8.73, 15.957, flooring)
  b.box(0, 4.387, -8.96, 8.76, 0.216, 16, white)
  for (const [x, z, w, d] of shell) b.box(x, 2.23, z, w, 4.46, d, wall)
  for (const [x, z, w, d, , yaw] of archiveReturn) b.box(x, 2.23, z, w, 4.46, d, wall, 0, yaw)
  b.box(0, 2.31, -16.618, 7.58, 2.991, 0.109, wood)
  b.panel(0, 3.262, -16.544, 5.063, 0.732, sign('常山地方文献展', '#36645b', '#ffe8be', 6.8))
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.981
    b.box(x, 1.913, -16.526, 0.817, 1.598, 0.098, white)
    b.panel(
      x,
      1.922,
      -16.463,
      0.727,
      1.458,
      sign(
        ['山川', '古驿', '乡音', '县志', '风俗', '物产', '乡贤'][i + 3],
        '#efe5c9',
        '#393e32',
        0.68,
        '500',
        '常山',
      ),
      0,
    )
  }
  b.box(4.379, 3.626, -4.167, 0.168, 1.315, 3.069, wall)
  b.box(4.256, 3.326, -4.142, 0.104, 0.529, 2.628, green)
  b.panel(4.191, 3.328, -4.142, 2.563, 0.469, sign('二楼阅览室   ↗', green, white, 5.463), -pi / 2)
  b.panel(4.268, 2.768, -7.318, 2.856, 0.604, sign('常山县图书馆', '#365f54', '#fff2d4', 4.73), -pi / 2)
  b.panel(-0.421, 3.612, -4.072, 2.854, 0.586, sign('← 外借   阅览室 →', '#35625a', '#fff4d8', 4.9))
  b.box(-0.421, 3.612, -4.118, 2.918, 0.636, 0.068, green)
  for (const s of [-1, 1]) {
    b.pole(-0.421 + s * 1.126, 4.09, -4.118, 0.023, 0.428, metal)
    for (const z of [-3, -7.412, -11.851, -14.31]) b.box(s * 1.766, 4.214, z, 2.17, 0.094, 0.221, light)
  }
  let index = 0
  for (const [kind, x, z, w, d, h, a] of items) {
    b.parent.copy(base).multiply(new T.Matrix4().makeRotationY(a).setPosition(x, deck, z))
    b.ao(0, 0, w + 0.612, d + 0.597, 0.013)
    if (kind === 'chair') chair(b, w, d)
    if (kind === 'table') study(b, w, d)
    if (kind === 'pier') b.box(0, 2.16, 0, w, 4.38, d, wall)
    if (kind === 'shelf') {
      if (h > 2)
        litShelf(
          b,
          w,
          d,
          h - deck,
          index,
          ['地方文献', '历史地理', '文学', '自然科学', '艺术'][index % 5],
        )
      else stack(b, w, d, h, index)
      index++
    }
    if (kind === 'case') exhibit(b, w, d)
    if (kind === 'desk') counter(b, w, d)
    if (kind === 'catalog') {
      b.box(0, 0.854, 0, w, 1.708, d, wood)
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 6; j++) {
          b.box(-w * 0.5, 0.22 + 0.244 * j, 0.407 * (i - 5), 0.075, 0.221, 0.393, edge)
          b.box(-w * 0.5 - 0.051, 0.226 + 0.244 * j, 0.407 * (i - 5), 0.039, 0.084, 0.172, metal)
          b.box(-w * 0.5 - 0.073, 0.236 + 0.244 * j, 0.407 * (i - 5), 0.014, 0.043, 0.138, white)
        }
    }
  }
  b.parent.copy(base).multiply(new T.Matrix4().makeRotationY(turn).setPosition(0, 0, wingAxis))
  b.ground(-wingLength / 2, deck - 0.004, -wingDepth / 2, wingLength, wingDepth, flooring)
  b.box(-wingLength / 2, 4.362, -wingDepth / 2, wingLength, 0.146, wingDepth, white)
  b.box(-wingLength / 2, 2.23, 0.124 - wingDepth, wingLength, 4.46, 0.248, wall)
  b.box(0.006, 2.23, -7.848, 0.198, 4.46, 3.614, wall)
  b.box(0.14 - wingLength, 2.23, -wingDepth / 2, 0.282, 4.46, wingDepth, wall)
  for (const t of [2.44, 6.573])
    for (let i = 0; i < 5; i++) {
      const u = 7.66 + 3.277 * i
      b.box(-u, 4.158, -t, 2.171, 0.121, 0.368, metal)
      for (const s of [-1, 1]) b.pole(-u, 4.082, -t + s * 0.084, 0.061, 2.035, light, 0, pi / 2)
    }
  const start = 6.136
  for (const y of [0.481, 4.11])
    b.box(-(start + wingLength) / 2, y, -0.105, wingLength - start, 0.766, 0.211, wall)
  for (let j = 0; j <= 4; j++) {
    const x = -(start + 0.18 + 4.276 * j)
    b.box(x, 2.165, -0.104, 0.365, 3.182, 0.225, wall)
    if (j === 4) break
    for (let k = 1; k < 4; k++) b.box(x - 1.069 * k, 2.231, -0.084, 0.065, 3.017, 0.087, metal)
    for (const y of [0.859, 3.054, 3.715]) b.box(x - 2.138, y, -0.081, 4.276, 0.079, 0.188, metal)
    b.box(x - 2.138, 0.814, -0.091, 4.267, 0.112, 0.47, edge)
  }
  b.parent.copy(base)
}
