import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng, light, parkTile, tile, leaves } from '../world/materials'
import { surface, skin, rail, lantern, type P, type Landmark, type LocalBox } from './landmarkShapes'
import { tree } from './landmarkGreen'
import { frontStep, run, rise, treadCount, platform } from './templeFloor'

const timber = '#692a22',
  dark = '#4a2723',
  lacquer = '#8d3825',
  gold = '#c89546',
  clay = '#b86a2c',
  stone = '#8c9089'
const bronze = '#395257',
  base = '#636c68'
const medal = new T.TorusGeometry(1, 0.079, 6, 40)
const drum = new T.CylinderGeometry(1, 1, 0.086, 36)
const boxes: LocalBox[] = [
  [0, -29.2, 54, 2.2, 7],
  [0, -20, 21, 12, 12],
  [-5.11, 5.8, 6.2, 7.2, 10],
  [5.11, 5.8, 6.2, 7.2, 10],
]
for (const s of [-1, 1]) {
  boxes.push(
    [s * 12.5, 6.1, 8.6, 0.6, 5],
    [s * 9.81, 14.91, 13.1, 5.22, 3.03],
    [s * 3.05, 15.12, 0.31, 5.33, 3.1],
    [s * 19.96, 0.5, 7.86, 58, 8],
    [s * 16.28, 18.75, 0.64, 11.82, 4],
    [s * 16.28, -25, 0.64, 14, 4],
    [s * 11.75, -19.98, 4, 8.6, 5],
  )
}
const ochre = new T.MeshStandardMaterial({
  map: canvas(512, 512, (g) => {
    const r = rng(120)
    g.fillStyle = '#df8234'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5600; i++) {
      g.fillStyle = i % 3 ? '#fffac40d' : '#73422712'
      g.fillRect(r() * 512, r() * 512, 1 + r() * 13, 1 + r() * 5)
    }
    const v = g.createLinearGradient(0, 0, 0, 512)
    for (const [p, c] of [
      [0, '#4018149a'],
      [0.21, '#70261417'],
      [0.72, '#eba93b17'],
      [1, '#76312756'],
    ] as const)
      v.addColorStop(p, c)
    g.fillStyle = v
    g.fillRect(0, 0, 512, 512)
  }),
})
const plaque = new T.MeshStandardMaterial({
  map: canvas(1200, 380, (g) => {
    g.fillStyle = '#271f20'
    g.fillRect(0, 0, 1200, 380)
    g.strokeStyle = '#b17d3c'
    g.lineWidth = 5
    g.strokeRect(14, 15, 1172, 349)
    g.fillStyle = '#e9b65f'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 253px "STXingkai",KaiTi,serif'
    for (const [i, c] of Array.from('殿王天').entries()) g.fillText(c, 241 + i * 361, 198)
  }),
})
function roof(b: Batch, y: number, z: number, width: number, depth: number, lift: number) {
  const half = width / 2,
    w = depth / 2,
    r = rng(263)
  for (const s of [-1, 1]) {
    const point = (u: number, t: number): P => [
      u * half * (0.74 + 0.26 * t),
      y + lift * ((1 - t) ** 1.68 + 0.26 * t * t * u ** 6),
      z + s * t * w,
    ]
    const form = surface('huayan-roof' + [s, width, depth, lift], 36, 10, (u, t) => point(u * 2 - 1, t))
    skin(b, form, [0, 0, 0], [1, 1, 1], clay)
    skin(b, form, [0, -0.172, 0], [1, 1, 1], dark)
    const grooves = Math.ceil(width / 0.215)
    for (let i = 0; i <= grooves; i++) {
      const u = (i * 2) / grooves - 1
      const color = ['#d48b38', '#dc9643', '#bf732e', '#c47c34'][Math.floor(r() * 4)]
      for (let k = 0; k < 5; k++) rail(b, point(u, k / 5), point(u, (k + 1) / 5), 0.09, color, 0.116)
      const [x, h, v] = point(u, 1)
      b.pole(x, h - 0.043, v, 0.147, 0.134, color, Math.PI / 2)
      if (i % 2 === 0) b.pole(x, h - 0.045, v + s * 0.071, 0.077, 0.017, '#f1b466', Math.PI / 2)
      if (i % 3 === 0) rail(b, [x, h - 0.179, v], [x * 0.931, h - 0.412, v - s * 1.31], 0.127, timber)
    }
    for (let k = 0; k < 40; k++) {
      const p = point(k / 20 - 1, 1),
        q = point((k + 1) / 20 - 1, 1)
      for (const [dy, c] of [
        [-0.133, lacquer],
        [-0.244, timber],
      ] as const)
        rail(b, [p[0], p[1] + dy, p[2]], [q[0], q[1] + dy, q[2]], 0.121, c, 0.124)
    }
    const hip = surface('huayan-end' + [s, width, depth, lift], 18, 9, (u, t): P => [
      s * half * (0.74 + 0.26 * t),
      y + lift * ((1 - t) ** 1.68 + 0.26 * t * t * (2 * u - 1) ** 6),
      z + (2 * u - 1) * t * w,
    ])
    skin(b, hip, [0, 0, 0], [1, 1, 1], clay)
    for (const d of [-1, 1]) {
      for (let j = 0; j < 8; j++) rail(b, point(d, j / 8), point(d, (j + 1) / 8), 0.211, clay, 0.249)
      const [x, h, v] = point(d, 1)
      rail(b, [x, h, v], [x + d * 0.275, h + 0.33, v + s * 0.188], 0.121, clay, 0.154)
      b.sphere(x, h - 0.338, v, 0.161, 0.17, 0.16, gold)
    }
    const X = half * 0.74 * s,
      Y = y + lift
    for (let k = 0; k < 4; k++) {
      b.box(
        X - s * 0.21 + k * s * 0.108,
        Y + 0.172 + k * 0.143,
        z,
        0.32 - k * 0.04,
        0.24,
        0.36,
        lacquer,
        0,
        0,
        -0.45 * s,
      )
      b.sphere(X - s * 0.59 - k * s * 0.24, Y + 0.24, z, 0.152, 0.219, 0.149, gold)
    }
  }
  b.box(0, y + lift + 0.032, z, width * 0.74, 0.262, 0.35, '#995125')
  b.box(0, y + lift + 0.166, z, width * 0.75, 0.085, 0.38, gold)
  for (const s of [-1, 1]) b.box(0, y - 0.521, z + s * (w - 1.12), width * 0.85, 0.442, 0.32, dark)
}
function post(b: Batch, x: number, y: number, z: number, h: number) {
  b.pole(x, y + h * 0.5, z, 0.322, h, timber)
  b.pole(x, y + 0.125, z, 0.535, 0.25, base)
  b.pole(x, y + 0.286, z, 0.466, 0.095, stone)
  for (let i = 0; i < 3; i++) {
    const t = y + h - 0.6 + i * 0.17
    b.box(x, t, z, 0.416 + i * 0.334, 0.169, 0.271, lacquer)
    b.box(x, t + 0.055, z, 0.35, 0.148, 0.49 + i * 0.34, timber)
    b.box(x, t + 0.036, z + 0.151, 0.295 + i * 0.35, 0.026, 0.033, gold)
  }
}
function tracery(b: Batch, x: number, y: number, z: number) {
  b.add(drum, x, y, z, 0.884, 1, 0.884, bronze, Math.PI * 0.5)
  b.add(medal, x, y, z + 0.052, 0.91, 0.91, 0.97, timber)
  b.add(medal, x, y, z + 0.063, 0.83, 0.83, 0.57, '#b18950')
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI * 0.25
    b.add(
      medal,
      x + 0.498 * Math.sin(a),
      y + 0.498 * Math.cos(a),
      z + 0.078,
      0.251,
      0.311,
      0.4,
      '#27393a',
      0,
      0,
      -a,
    )
    b.add(
      medal,
      x + 0.376 * Math.sin(a),
      y + 0.376 * Math.cos(a),
      z + 0.089,
      0.103,
      0.325,
      0.28,
      '#72969a',
      0,
      0,
      -a,
    )
  }
  b.sphere(x, y, z + 0.1, 0.247, 0.245, 0.09, '#daae67')
}
function templeHall(b: Batch, y: number, z: number, w: number, open: boolean) {
  const d = open ? 7.1 : 10.7,
    f = z + d * 0.5,
    crown = y + 5.38
  b.box(0, crown - 0.771, z, w, 1.37, d, ochre)
  for (const e of [-1, 1]) {
    const x = e * (w / 4 + 1.08)
    b.box(x, y + 2.13, z, w / 2 - 2.16, 4.29, d, ochre)
    b.box(x, y + 0.273, z, w / 2 - 2.13, 0.538, d + 0.04, base)
    for (const side of [-1, 1]) post(b, e * (side === 1 ? w * 0.41 : 2.19), y, f + 0.27, 4.97)
    tracery(b, x, y + 2.226, f + 0.051)
    b.box(e * 1.978, y + 1.966, f + 0.035, 0.241, 3.932, 0.372, lacquer)
    b.box(e * 1.82, y + 1.912, f - 0.62, 0.132, 3.707, 1.59, timber)
    for (let i = 0; i < 6; i++)
      b.pole(e * 1.735, y + 0.612 + i * 0.491, f - 0.35, 0.072, 0.053, gold, 0, Math.PI / 2)
    lantern(b, e * 3.26, y + 3.917, f + 0.836, 0.395)
    for (let i = 0; i < 6; i++)
      b.box(e * (0.29 + i * 0.562), crown - 0.311, f + 0.394, 0.203, 0.932, 0.33, timber)
  }
  b.box(0, crown - 0.415, z, w + 0.385, 0.34, d + 0.8, dark)
  b.box(0, y + 3.955, f + 0.232, 4.29, 0.266, 0.323, lacquer)
  if (open) {
    b.box(0, y + 4.46, f + 0.583, 3.55, 1.126, 0.191, '#241514')
    b.panel(0, y + 4.455, f + 0.686, 3.518, 1.096, plaque)
    for (let j = 0; j < 4; j++) {
      b.box(0, y + 4.053, z - 2.9 + j * 1.79, 4.392, 0.23, 0.241, timber)
      for (const s of [-1, 1]) b.pole(s * 1.99, y + 1.97, z - 2.9 + j * 1.79, 0.278, 3.99, timber)
    }
    b.box(0, y + 4.25, z, 4.31, 0.094, d, '#442822')
  } else {
    b.box(0, y + 2, z, 4.4, 4.2, d, '#421712')
    for (let k = -4; k <= 4; k++) {
      b.box(k * 0.458, y + 1.94, f + 0.026, 0.425, 3.759, 0.09, timber)
      b.box(k * 0.458, y + 2.46, f + 0.081, 0.37, 2.19, 0.035, '#35201b')
      for (let j = -1; j <= 1; j++)
        b.box(k * 0.458 + j * 0.11, y + 2.46, f + 0.104, 0.021, 2.23, 0.021, lacquer)
    }
  }
  roof(b, crown, z, w + 3.71, d + 3.56, 1.82)
  b.box(0, crown + 1.8, z, w - 1, 2.11, d - 0.796, dark)
  for (const s of [-1, 1]) {
    const v = z + s * (d * 0.5 - 0.343)
    for (let k = -5; k <= 5; k++) {
      const x = (k * (w - 1)) / 11
      b.box(x, crown + 2.175, v, (w - 1) / 11 - 0.15, 1.19, 0.094, '#2b2423')
      for (let j = -3; j <= 3; j++)
        b.box(x + (j * (w - 1)) / 91, crown + 2.156, v + s * 0.065, 0.041, 1.194, 0.073, timber)
      for (const h of [1.68, 2.11, 2.513])
        b.box(x, crown + h, v + s * 0.082, (w - 1) / 11, 0.042, 0.048, lacquer)
      if (k % 2 === 0) b.pole(x, crown + 2.266, v + s * 0.175, 0.177, 1.78, lacquer)
    }
  }
  roof(b, crown + 3.155, z, w + 1.74, d + 2.158, 2.29)
}
function gallery(b: Batch, s: number) {
  const prev = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeRotationY(-s * Math.PI * 0.5).setPosition(s * 20.46, 0, 0.3))
  b.box(0, 4.61, 0, 57, 9, 6.71, ochre)
  for (const y of [0, 4.33]) {
    b.box(0, y + 0.25, 3.49, 56, 0.31, 0.726, timber)
    for (let j = -9; j <= 9; j++) {
      const x = j * 2.902
      b.box(x, y + 2.4, 3.38, 2.57, 3.46, 0.148, timber)
      for (let i = -1; i <= 1; i++) {
        b.box(x + i * 0.786, y + 2.94, 3.471, 0.728, 1.93, 0.053, '#392822')
        for (let k = -2; k <= 2; k++)
          b.box(x + i * 0.786 + k * 0.138, y + 2.94, 3.51, 0.039, 1.91, 0.053, lacquer)
        b.box(x + i * 0.786, y + 1.236, 3.478, 0.684, 0.991, 0.07, lacquer)
      }
      post(b, x - 1.386, y + 0.137, 3.869, 4.25)
      if (y > 0)
        for (let i = -4; i <= 4; i++)
          b.box(x + 0.315 * i, y + 0.711, 4.115, 0.063, 0.916, 0.066, timber)
    }
    b.box(0, y + 4.205, 3.94, 57, 0.313, 1.353, timber)
  }
  b.box(0, 5.52, 4.115, 57, 0.14, 0.17, lacquer)
  b.box(0, 5.568, 4.115, 57, 0.073, 0.19, gold)
  roof(b, 9.02, 0, 60, 10.81, 2.246)
  b.parent.copy(prev)
}
function camphor(b: Batch, x: number, y: number, z: number, seed: number) {
  const r = rng(seed)
  const bark = '#514333'
  for (let j = 0; j < 14; j++) {
    const a = j * 2.399
    rail(
      b,
      [x, y + 0.95, z],
      [x + Math.cos(a) * 1.47, y + 0.033, z + Math.sin(a) * 1.47],
      0.366,
      bark,
      0.39,
    )
  }
  b.pole(x, y + 2.4, z, 0.93, 4.98, bark)
  for (let j = 0; j < 12; j++) {
    const a = j * 2.399,
      d = 2.37 + r() * 3.9
    const k: P = [x + d * 0.42 * Math.cos(a), y + 4.23 + r() * 3.12, z + d * 0.42 * Math.sin(a)]
    const end: P = [x + d * Math.cos(a), y + 7.55 + r() * 5.6, z + d * Math.sin(a)]
    rail(b, [x, y + 1.64 + r() * 2, z], k, 0.365, bark)
    rail(b, k, end, 0.239, bark)
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.58 + a
      const h: P = [
        end[0] + 1.72 * Math.cos(angle),
        end[1] + r() * 2.13,
        end[2] + 1.72 * Math.sin(angle),
      ]
      rail(b, end, h, 0.122, bark)
      b.sphere(...h, 3.13, 2.21, 3.3, i % 2 ? '#394e28' : '#516537')
      for (let m = 0; m < 14; m++) {
        const t = 2.399 * m
        b.panel(
          h[0] + Math.cos(t) * 1.53,
          h[1] + r() * 2.17 - 1.21,
          h[2] + Math.sin(t) * 1.54,
          2.649,
          2.36,
          leaves,
          t,
          r() * 2.41 - 1.24,
          m % 3 ? '#567437' : '#708c43',
        )
      }
    }
  }
  b.ao(x, z, 10, 9, y + 0.022)
}
export const huayan: Landmark = {
  w: 64,
  d: 76,
  h: 17,
  boxes,
  build(b) {
    const y = platform
    b.ground(0, 0.127, 26.1, 39, 23.8, parkTile, 6)
    b.box(0, y * 0.5, -8.08, 32.9, y, 41.965, base)
    b.ground(0, y + 0.006, -8, 32.87, 41.79, tile, 7)
    for (let i = 0; i < treadCount; i++) {
      const top = 0.12 + (i + 1) * rise,
        v = frontStep - run * i
      b.box(0, top * 0.5, v - run * 0.5, 5.917, top, run, stone)
      b.box(0, top - 0.026, v, 5.912, 0.048, 0.059, '#aaaca1')
      for (let j = -1; j <= 1; j++) b.box(j * 1.71, top + 0.002, v - 0.22, 0.012, 0.004, run, base)
    }
    templeHall(b, y, 5.78, 16.44, true)
    templeHall(b, y, -20.1, 20.32, false)
    for (const s of [-1, 1]) {
      gallery(b, s)
      b.box(12 * s, y + 1.85, 6.16, 8.143, 3.72, 0.434, '#e3d7bc')
      b.box(12 * s, y + 3.74, 6.16, 8.34, 0.18, 0.789, clay)
      b.box(9.8 * s, y / 2, 15.29, 13.46, y, 4.795, stone)
      b.ground(s * 9.8, y + 0.005, 15.29, 13.28, 4.78, parkTile, 4)
      for (let i = 0; i <= 6; i++) {
        const x = (3.08 + i * 2.144) * s
        b.box(x, y + 0.515, 17.574, 0.255, 1.125, 0.262, base)
        b.sphere(x, y + 1.131, 17.574, 0.337, 0.427, 0.344, stone)
        if (i === 6) continue
        b.box(x + s * 1.068, y + 0.398, 17.574, 1.92, 0.454, 0.146, stone)
        b.box(x + s * 1.068, y + 0.878, 17.574, 2.16, 0.122, 0.15, base)
        for (let j = 0; j < 12; j++)
          b.box(x + s * (0.18 + j * 0.16), y + 0.659, 17.574, 0.037, 0.36, 0.036, stone)
      }
      for (let i = 0; i <= 5; i++) {
        const v = frontStep - run * 2 * i,
          h = 0.12 + i * 2 * rise
        b.box(3.036 * s, h + 0.554, v, 0.238, 1.245, 0.226, base)
        b.sphere(3.036 * s, h + 1.212, v, 0.295, 0.361, 0.29, stone)
      }
      for (const dh of [0.152, 0.938])
        rail(
          b,
          [s * 3.036, 0.12 + dh, frontStep],
          [s * 3.036, y + dh, frontStep - treadCount * run],
          0.184,
          stone,
        )
      b.box(s * 15.94, 0.554, 24.58, 0.618, 1.036, 14, stone)
      for (let j = 0; j < 4; j++)
        tree(b, s * (12.4 + (j % 2) * 1.64), 19.76 + 4.97 * j, 8 + j, 0.75 + j * s * 389)
      for (let j = 0; j < 6; j++) {
        b.box(s * 6.44, 0.12, 18.96 + 3.31 * j, 0.119, 0.024, 3.256, base)
        b.box(s * 10.46, y + 0.05, -11.32 + 2.84 * j, 1.08, 0.087, 1.08, stone)
      }
      for (let j = -2; j < 3; j++) {
        tree(b, s * 27.6, 12 * j, 10 + Math.abs(j) * 0.61, 6351 + j + s * 37)
      }
    }
    camphor(b, 4.93, y, 15.37, 3542)
    camphor(b, -8.49, y, 14.18, 6549)
    b.ao(0, 9.5, 21, 5.92, y + 0.021)
    for (const x of [-10, 10]) {
      b.box(x, y + 0.69, -4, 0.906, 1.38, 0.907, stone)
      b.box(x, y + 1.515, -4, 1.03, 0.17, 1.03, base)
      b.box(x, y + 1.92, -4, 0.758, 0.7, 0.757, light)
      b.box(x, y + 2.336, -4, 1.15, 0.165, 1.15, base)
      b.sphere(x, y + 2.516, -4, 0.43, 0.49, 0.431, stone)
    }
  },
}
