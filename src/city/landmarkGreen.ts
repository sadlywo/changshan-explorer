import * as T from 'three'
import type { Batch } from '../world/batch'
import { grass, leaves, light, parkTile, rng, tile } from '../world/materials'
import { rail, skin, stone, surface, tau, type as lettering } from './landmarkShapes'
import type { Landmark, LocalBox, P } from './landmarkShapes'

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

// An original bronze horse and a rising ribbon. The photo fixes neither pose nor scale.
const bronze = new T.MeshStandardMaterial({ color: '#654f3e', roughness: 0.46, metalness: 0.36 })
let bronzeParts: T.BufferGeometry | undefined
function horse() {
  if (bronzeParts) return bronzeParts
  const coords: number[] = [],
    normals: number[] = []
  const part = (g: T.BufferGeometry) => {
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      ix = g.index
    for (let i = 0; i < (ix?.count ?? p.count); i++) {
      const j = ix ? ix.getX(i) : i
      coords.push(p.getX(j), p.getY(j), p.getZ(j))
      normals.push(n.getX(j), n.getY(j), n.getZ(j))
    }
  }
  function mass(x: number, y: number, z: number, a: number, w: number, h: number, d: number) {
    part(new T.SphereGeometry(1, 14, 8).scale(w, h, d).rotateZ(a).translate(x, y, z))
  }
  function curved(path: P[], r: number) {
    const c = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    part(new T.TubeGeometry(c, 16, r, 8, false))
  }
  mass(0.08, 6.542, 0, -0.409, 1.725, 0.692, 0.612)
  mass(-0.064, 6.371, 0, -0.336, 1.148, 0.69, 0.608)
  mass(-0.872, 7.031, 0, 0.18, 0.762, 0.789, 0.62)
  mass(1.269, 6.048, 0, -0.454, 0.737, 0.737, 0.589)
  mass(-1.225, 7.721, 0, 0.386, 0.482, 1.084, 0.408)
  mass(-0.991, 7.844, 0, 0.573, 0.432, 0.872, 0.36)
  mass(-1.779, 8.317, 0, 0.412, 0.637, 0.387, 0.358)
  mass(-2.271, 8.011, 0, 0.727, 0.527, 0.237, 0.223)
  mass(-2.555, 7.805, 0, 0.556, 0.208, 0.207, 0.264)
  for (const s of [-1, 1]) {
    mass(-1.575, 8.766, 0.192 * s, 0.243, 0.09, 0.307, 0.081)
    mass(-1.99, 8.423, 0.311 * s, 0, 0.072, 0.058, 0.055)
    mass(-0.887, 6.927, 0.41 * s, -0.445, 0.262, 0.562, 0.241)
    mass(1.241, 5.78, 0.363 * s, 0.25, 0.399, 0.624, 0.307)
    const z = s * 0.384,
      dy = s * 0.186
    curved(
      [
        [-1.189, 6.841, z],
        [-1.765, 6.608 + dy, z],
        [-2.374, 6.908 + dy, z],
        [-2.803, 6.345 + dy, z],
        [-3.096, 6.183 + dy, z],
      ],
      0.131,
    )
    mass(-3.133, 6.146 + dy, z, 0.394, 0.217, 0.136, 0.145)
    curved(
      [
        [1.286, 5.78, z],
        [1.111, 5.119 + dy, z],
        [1.81, 4.582, z],
        [2.197, 4.098 + dy, z],
      ],
      0.154,
    )
    mass(2.222, 4.049 + dy, z, 0.065, 0.202, 0.152, 0.173)
  }
  for (let j = 0; j < 6; j++) {
    const s = j * 0.137
    curved(
      [
        [-1.449 + s * 0.45, 8.416 - s * 0.98, -0.047],
        [-0.916 + s, 8.364 - s * 0.661, 0.023],
        [-0.327 + s, 8.12 - s * 0.448, 0.033],
        [0.117 + Math.sin(j * 2.25) * 0.317, 8.36 - s * 0.593, -0.069],
      ],
      0.079,
    )
    curved(
      [
        [1.671, 6.298, s * 0.419],
        [2.162, 6.016 + s * 0.21, 0.037],
        [2.791, 6.32 + s * 0.518, 0.052],
        [3.475 + Math.sin(j) * 0.19, 5.622 + s * 1.271, 0.203],
      ],
      0.106,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return (bronzeParts = g)
}

function statue(b: Batch, z: number) {
  b.pole(0, 0.25, z, 5.182, 0.237, '#787169')
  b.pole(0, 0.478, z, 4.847, 0.228, '#625a53')
  b.pole(0, 0.715, z, 4.331, 0.254, '#5c5953')
  for (let j = 0; j < 3; j++) {
    const ribbon = surface('wenfeng-fin-' + j, 8, 22, (u, t) => {
      const r = 1.358 + 0.693 * Math.sin(t * 3.87) + 0.25 * j
      const a = t * 3.39 - 0.49
      const x = 1.27 - Math.sin(a) * r + (u - 0.5) * (1.112 - 0.575 * t)
      const y = 0.807 + t * (4.75 - j * 0.327) + Math.cos(u * 3.14) * 0.136
      return [x, y, Math.sin(t * 5.78) * 0.335 + 0.49 * (j - 1) + (u - 0.5) * 0.749]
    })
    skin(b, ribbon, [0, 0, z], [1, 1, 1], ['#625443', '#8b6949', '#625549'][j])
  }
  for (let i = 0; i < 3; i++)
    rail(b, [i * 0.536 - 0.578, 0.68, z], [1.933, 4.368, z + (i - 1) * 0.27], 0.274, '#69533e')
  b.add(horse(), 0, 0, z, 1, 1, 1, bronze)
  b.ao(0, z, 9, 8, 0.167)
}

const squareBoxes: LocalBox[] = [[0, -12.4, 4.9, 4.9, 8.9]]
for (const s of [-1, 1]) {
  for (const j of [-1, 1]) squareBoxes.push([s * 20.1, 15.61 * j, 7.38, 4.76, 7.2])
  for (let j = -1; j <= 1; j++) squareBoxes.push([s * 21.859, j * 8.5, 0.299, 0.299, 5.61])
  for (let j = -1; j <= 1; j++) squareBoxes.push([s * (6.97 + j * 3.129), -13.23, 0.589, 0.648, 2.239])
  squareBoxes.push([s * 19.768, 4.741, 2.047, 0.629, 1.08])
  squareBoxes.push([s * 19.768, -5.48, 2.047, 0.629, 1.08])
  squareBoxes.push([s * 10.02, -18.96, 10.41, 3.456, 6.65], [s * 24.41, 0.24, 2.624, 21.43, 6.84])
  squareBoxes.push([s * 16.668, 20.861, 12.167, 2.439, 1.12])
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
  for (const j of [-1, 1]) tree(b, s * (10.018 + 2.682 * j), -18.963, 6.63 - 0.428 * j, j * 515 + s)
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
    b.ground(0, 0.137, 0, 53.968, 47.93, tile)
    for (let i = -4; i <= 4; i++) b.ground(i * 5.8, 0.139, 0, 0.053, 47.7, '#9c9280')
    for (let i = -3; i <= 3; i++) b.ground(0, 0.14, i * 5.8, 53.9, 0.05, '#968f80')
    const circle = surface('plaza-ring', 72, 1, (u, t) => [
      (1 - t * 0.018) * Math.sin(u * tau),
      0,
      (1 - t * 0.018) * Math.cos(u * tau),
    ])
    for (const r of [2.112, 7.651, 13.292, 13.855]) {
      skin(b, circle, [0, 0.152, 4.824], [r, 1, r], '#645952')
    }
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      skin(
        b,
        circle,
        [6.09 * Math.cos(a), 0.154, 4.824 + 6.09 * Math.sin(a)],
        [6.27, 1, 6.27],
        '#7f6d5a',
      )
    }
    statue(b, -12.4)
    b.box(0, 0.57, -10.006, 2.625, 0.589, 0.461, '#625850')
    b.panel(0, 0.601, -9.748, 2.324, 0.429, lettering('文 峰 广 场', '#dfc492'))
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24,
        x = 13.557 * Math.sin(a),
        z = 4.824 + 13.557 * Math.cos(a)
      b.pole(x, 0.157, z, 0.224, 0.031, '#545551')
      b.pole(x, 0.174, z, 0.138, 0.018, light)
    }
    for (const s of [-1, 1]) {
      border(b, s)
      for (const j of [-1, 1]) {
        const x = s * 20.1,
          z = j * 15.61
        bed(b, x, z, 7.378, 4.74)
        tree(b, x, z, 7.74, j === s ? 4 : 6)
      }
      for (let j = -1; j <= 1; j++) {
        lamp(b, s * 21.859, j * 8.5)
        const x = s * (6.97 + j * 3.129)
        b.box(x, 1.27, -13.23, 0.518, 2.296, 0.573, '#928677')
        b.box(x, 2.426, -13.23, 0.629, 0.161, 0.683, '#bfad92')
        b.box(x, 2.051, -12.931, 0.327, 0.315, 0.048, light)
      }
      bench(b, s * 19.768, 4.741)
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
