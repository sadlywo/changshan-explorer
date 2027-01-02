import * as T from 'three'
import { type Batch } from '../world/batch'
import { canvas, rng, sign } from '../world/materials'
import { type LocalBox, rail, surface, skin } from './landmarkShapes'
import { oak } from './lizeMaterials'
import { middleFloor, rearFloor } from './chengFloor'

const wood = '#573524',
  rim = '#995d38',
  dark = '#372821',
  straw = '#cda978',
  stone = '#817966',
  ink = '#252722',
  china = '#9dbab0'
const half = Math.PI / 2

// These are game furnishings, not recorded possessions. Each footprint is
// shared by the mesh and the barrier, including the low stools and planters.
type Item =
  | 'beam'
  | 'mortar'
  | 'pot'
  | 'jar'
  | 'console'
  | 'chair'
  | 'tea'
  | 'desk'
  | 'lowSeat'
  | 'shelf'
  | 'bench'
type Piece = [Item, number, number, number, number, number]
const pieces: Piece[] = [
  ['beam', -3.19, 0.01, 1.12, 3.41, 0.918],
  ['mortar', 3.19, 0.01, 1.12, 3.41, 0.918],
  ['pot', -2.807, 8.567, 0.719, 0.719, 0.737],
  ['jar', 2.762, 5.807, 0.783, 0.783, 0.891],
  ['pot', 2.796, -8.492, 0.719, 0.719, 0.737],
  ['jar', -2.779, -5.756, 0.783, 0.783, 0.891],
  ['console', 0, -17.136, 3.887, 0.663, 1.092],
  ['chair', -1.484, -15.587, 0.718, 0.754, 1.267],
  ['chair', 1.484, -15.587, 0.718, 0.754, 1.267],
  ['tea', 0, -15.112, 1.39, 0.833, 0.813],
  ['desk', -4.453, -15.513, 2.65, 1.042, 0.922],
  ['lowSeat', -4.366, -14.443, 0.574, 0.485, 0.514],
  ['shelf', 4.482, -17.29, 3.172, 0.608, 2.356],
  ['bench', 4.513, -13.992, 2.491, 0.461, 0.496],
]
function base(z: number) {
  return z < -10 ? rearFloor : Math.abs(z) < 4 ? middleFloor : 0.133
}
export const roomBoxes: LocalBox[] = pieces.map(([, x, z, w, d, h]) => [x, z, w, d, h + base(z)])

// Brush-painted landscape for the hanging scroll. No external image or writing.
function scrollPaper() {
  const random = rng(586),
    map = canvas(512, 768, (g) => {
      g.fillStyle = '#e5d6b4'
      g.fillRect(0, 0, 512, 768)
      for (let i = 0; i < 4; i++) {
        const phase = random() * 6.28
        for (let x = 0; x < 512; x += 2) {
          const y =
            212 +
            i * 82 +
            Math.sin(x * 0.011 + phase) * 73 +
            Math.cos(0.042 * x + phase) * 21 +
            12 * random()
          const tint = g.createLinearGradient(0, y, 0, y + 207)
          tint.addColorStop(0, ['#6e767047', '#706f6781', '#484e4485', '#3d4943bb'][i])
          tint.addColorStop(1, '#e5d6b400')
          g.fillStyle = tint
          g.fillRect(x, y, 3, 208)
        }
      }
      g.fillStyle = '#bd5733'
      g.beginPath()
      g.arc(335, 169, 27, 0, Math.PI * 2)
      g.fill()
      for (let j = 0; j < 34; j++) {
        const x = random() * 512,
          y = 666 + 64 * random() - Math.abs(x - 256) * 0.45
        g.fillStyle = '#333932'
        g.fillRect(x, y - 43, 3, 79)
        for (let k = 0; k < 28; k++) {
          g.fillStyle = k % 2 ? '#384336c4' : '#4a504591'
          g.beginPath()
          g.ellipse(
            x - 16 + random() * 34,
            y + random() * 32 - 58,
            3 + random() * 14,
            2 + random() * 6,
            0,
            0,
            6.29,
          )
          g.fill()
        }
      }
      g.fillStyle = '#ab452f'
      g.fillRect(433, 82, 25, 42)
      g.strokeStyle = '#e4bd94'
      g.strokeRect(437, 86, 17, 34)
      for (let i = 0; i < 20000; i++) {
        g.fillStyle = i % 2 ? '#fff8d417' : '#3927190b'
        g.fillRect(random() * 512, random() * 768, 2, 6)
      }
    })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffdcad',
    emissiveIntensity: 0.117,
    roughness: 0.96,
  })
}
const scroll = scrollPaper()
const profiles: Record<string, [number, number][]> = {
  jar: [
    [0.23, 0],
    [0.279, 0.061],
    [0.385, 0.384],
    [0.353, 0.685],
    [0.322, 0.746],
    [0.365, 0.767],
    [0.36, 0.839],
    [0.312, 0.841],
    [0.31, 0.76],
  ],
  pot: [
    [0.167, 0],
    [0.193, 0.06],
    [0.281, 0.426],
    [0.317, 0.461],
    [0.317, 0.52],
    [0.27, 0.52],
  ],
  vase: [
    [0.075, 0],
    [0.087, 0.043],
    [0.142, 0.235],
    [0.134, 0.307],
    [0.061, 0.416],
    [0.059, 0.53],
    [0.084, 0.566],
    [0.053, 0.571],
  ],
  bowl: [
    [0.049, 0],
    [0.078, 0.042],
    [0.104, 0.11],
    [0.089, 0.109],
    [0.042, 0.024],
    [0.0, 0.022],
  ],
}
profiles.teapot = [
  [0.062, 0],
  [0.078, 0.012],
  [0.078, 0.022],
  [0.112, 0.043],
  [0.139, 0.084],
  [0.139, 0.132],
  [0.103, 0.168],
  [0.083, 0.174],
  [0.093, 0.188],
  [0.073, 0.191],
  [0.075, 0.197],
  [0.052, 0.213],
  [0.016, 0.218],
  [0.023, 0.237],
  [0.015, 0.248],
  [0, 0.248],
]
const glaze = new T.MeshStandardMaterial({
  map: canvas(256, 256, (g) => {
    const band = g.createLinearGradient(0, 0, 0, 256)
    band.addColorStop(0, '#eee9e0')
    band.addColorStop(0.37, '#fcfcfc')
    band.addColorStop(0.58, '#dad5c8')
    band.addColorStop(0.9, '#71716b')
    band.addColorStop(1, '#ab9e91')
    g.fillStyle = band
    g.fillRect(0, 0, 256, 256)
    for (const x of [0, 112, 256]) {
      const highlight = g.createRadialGradient(x, 91, 0, x, 91, 65)
      highlight.addColorStop(0, '#fffcefef')
      highlight.addColorStop(1, '#fffcef00')
      g.fillStyle = highlight
      g.fillRect(x - 65, 25, 130, 130)
      g.fillStyle = '#fffdf2'
      g.fillRect(x + 19, 91, 2, 31)
    }
  }),
  roughness: 0.32,
})
const handle = new T.TorusGeometry(0.062, 0.013, 9, 28)
const vessels = Object.fromEntries(
  Object.entries(profiles).map(([key, points]) => [
    key,
    new T.LatheGeometry(
      points.map(([x, y]) => new T.Vector2(x, y)),
      24,
    ),
  ]),
)
function sprig(b: Batch, x: number, y: number, z: number, size: number) {
  const shape = surface('cheng-leaf', 3, 5, (u, t) => [
    (u - 0.5) * Math.sin(t * Math.PI) * 0.141,
    0.68 * t - 0.39 * t * t - (0.5 - u) ** 2 * 0.09,
    t * 0.354,
  ])
  for (let i = 0; i < 14; i++) {
    const scale = size * (0.75 + 0.26 * Math.cos(i * 2.1))
    skin(
      b,
      shape,
      [x, y, z],
      [scale, scale * (1 + (i % 3)), scale],
      ['#446143', '#6a7d48', '#435639'][i % 3],
      i * 2.4,
    )
  }
}
function vessel(
  b: Batch,
  kind: 'jar' | 'pot' | 'vase' | 'bowl',
  x: number,
  y: number,
  z: number,
  color: string,
) {
  b.add(vessels[kind], x, y, z, 1, 1, 1, glaze, 0, 0.573, 0, new T.Color(color))
  if (kind === 'vase' || kind === 'bowl') b.ao(x, z, 0.377, 0.336, y + 0.003)
  if (kind === 'pot') {
    b.pole(x, y + 0.461, z, 0.549, 0.054, '#443425')
    sprig(b, x, y + 0.48, z, 1.389)
  } else if (kind === 'jar') {
    b.pole(x, y + 0.762, z, 0.628, 0.012, '#455955')
    for (const v of [0.22, 0.572, 0.62]) b.pole(x, y + v, z, v < 0.3 ? 0.658 : 0.756, 0.021, '#77695a')
    b.sphere(x + 0.115, y + 0.773, z, 0.171, 0.008, 0.158, '#708956')
  } else if (kind === 'vase') {
    for (const v of [0.044, 0.523]) b.pole(x, y + v, z, v > 0.3 ? 0.125 : 0.181, 0.019, '#365f64')
    for (const dy of [0.219, 0.244, 0.251]) b.pole(x, y + dy, z, 0.282, 0.006, '#355559')
    sprig(b, x, y + 0.54, z, 0.695)
  } else b.pole(x, y + 0.083, z, 0.15, 0.009, '#8f502b')
}

function frame(b: Batch, w: number, d: number, h: number) {
  const base = w > 0.9 ? 0.073 : 0.053
  b.box(0, h - 0.042, 0, w, 0.084, d, oak)
  b.box(0, h - 0.105, 0, w - 0.052, 0.066, d - 0.059, rim)
  for (const s of [-1, 1]) {
    b.box(0, h - 0.019, s * (d * 0.5 - 0.007), w, 0.012, 0.019, '#a77448')
    b.box(s * (w * 0.5 - 0.008), h - 0.025, 0, 0.019, 0.022, d - 0.042, rim)
  }
  for (const k of [-1, 1]) {
    const x = k * (w * 0.5 - 0.089),
      z = k * (d * 0.5 - 0.085)
    for (const s of [-1, 1]) {
      b.box(x, h * 0.49, s * Math.abs(z), base, h * 0.974, base, oak)
      b.box(x, 0.044, s * Math.abs(z), base + 0.019, 0.088, base + 0.019, dark)
    }
    b.box(0, h - 0.174, z, w - 0.14, 0.122, base, wood)
    b.box(x, 0.164, 0, base, 0.056, d - 0.117, rim)
    b.box(0, 0.183, z, w - 0.134, 0.054, base, oak)
    if (w > 1.2)
      for (const s of [-1, 1])
        rail(
          b,
          [x, h - 0.416, s * Math.abs(z)],
          [x - k * 0.278, h - 0.144, s * Math.abs(z)],
          0.071,
          rim,
        )
  }
}
const oldBeam = new T.MeshStandardMaterial({
  roughness: 0.85,
  map: canvas(768, 128, (g) => {
    const random = rng(961)
    g.fillStyle = '#95643a'
    g.fillRect(0, 0, 768, 128)
    for (let i = 0; i < 1040; i++) {
      g.fillStyle = random() < 0.55 ? '#3d1a0838' : '#d6b7773c'
      g.fillRect(random() * 768, random() * 128, 24 + random() * 183, 0.5 + random() * 2)
    }
    g.fillStyle = '#41261e'
    g.beginPath()
    g.moveTo(0, 52)
    g.lineTo(164, 47)
    g.lineTo(199, 55)
    g.lineTo(366, 56)
    g.lineTo(195, 58)
    g.lineTo(163, 51)
    g.lineTo(0, 60)
    g.fill()
    for (const x of [74, 227]) {
      g.fillStyle = '#c69556'
      g.beginPath()
      for (const s of [-1, 1]) {
        g.lineTo(x + 16 * s, 55 + 18 * s)
        g.lineTo(x + 8 * s, 55)
        g.lineTo(x + 16 * s, 55 - 18 * s)
      }
      g.fill()
    }
  }),
})
function conservation(b: Batch, left: boolean, w: number, d: number, h: number) {
  frame(b, w, d, h)
  // Joint mockup with an exposed shoulder and tenon; the second bench has
  // staggered courses in pale mortar and a row of curved pan tiles.
  if (left) {
    b.box(0, h + 0.092, 0, 0.638, 0.184, 2.94, oldBeam)
    for (const k of [-1, 1]) {
      b.box(k * 0.156, h + 0.329, -0.466, 0.128, 0.356, 0.601, '#bc8651')
      b.pole(k * 0.156, h + 0.351, -0.352, 0.053, 0.156, '#704322', 0, half)
    }
    b.box(0, h + 0.326, 0.778, 0.374, 0.282, 0.909, oldBeam)
    b.box(0, h + 0.334, 0.112, 0.156, 0.118, 0.458, straw)
    for (const z of [-1.18, 1.352]) {
      b.box(0, h + 0.099, z, 0.648, 0.199, 0.087, '#50463a')
      for (const x of [-0.324, 0.324]) b.pole(x, h + 0.093, z, 0.039, 0.012, brassTone, 0, half)
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.372 + i * 0.047
      b.box(x, h + 0.016, -0.341, 0.031 - i * 0.004, 0.018, 0.372, '#bdc5bf')
      b.pole(x, h + 0.02, -0.514, 0.043, 0.039, brassTone, half)
      b.pole(x, h + 0.021, -0.637, 0.04, 0.277, rim, half)
    }
  } else {
    b.box(0, h + 0.245, -0.666, 0.371, 0.472, 1.34, '#d4c6ae')
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const length = i % 2 && j === 3 ? 0.225 : 0.329
        b.box(
          0,
          h + 0.05 + 0.094 * i,
          -1.161 + j * 0.33 + (i % 2) * (j === 3 ? 0.052 : 0.105),
          0.386,
          0.082,
          length - 0.016,
          ['#6d635b', '#797270', '#726d61'][(i + j) % 3],
        )
      }
    const pan = surface('cheng-pan', 12, 1, (u, v) => [
      (u - 0.5) * 0.28,
      0.075 * (2 * u - 1) ** 2,
      v * 0.415,
    ])
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++)
        skin(
          b,
          pan,
          [(i - 1) * 0.286, h + 0.014 + j * 0.048, 0.395 + 0.06 * i],
          [1, 1, 1],
          j % 2 ? '#575953' : '#737370',
        )
    b.box(0, h + 0.032, 1.16, 0.572, 0.062, 0.33, '#b78652')
    b.box(0, h + 0.081, 1.16, 0.331, 0.066, 0.091, wood)
  }
}

function display(b: Batch, p: Piece) {
  const [kind, , , w, d, h] = p
  b.ao(0, 0, w + 0.605, d + 0.637, 0.009)
  if (kind === 'pot' || kind === 'jar') {
    vessel(b, kind, 0, 0, 0, kind === 'pot' ? '#89543c' : '#635747')
    return
  }
  if (kind === 'beam' || kind === 'mortar') {
    conservation(b, kind === 'beam', w, d, h)
    return
  }
  if (kind === 'chair') {
    frame(b, w, d, 0.532)
    for (const k of [-1, 1]) {
      b.box(k * 0.266, 0.867, -0.303, 0.064, 0.777, 0.071, oak)
      b.box(k * 0.267, 0.652, 0.194, 0.059, 0.294, 0.062, oak)
      b.box(k * 0.267, 0.797, -0.028, 0.087, 0.053, 0.638, oak)
    }
    b.box(0, 0.858, -0.306, 0.269, 0.632, 0.069, wood)
    b.box(0, 0.96, -0.267, 0.187, 0.187, 0.021, rim, 0, 0, 0.785)
    b.box(0, h - 0.044, -0.302, w, 0.091, 0.118, oak)
    b.box(0, 0.542, 0, w - 0.216, 0.027, d - 0.218, straw)
    return
  }
  if (kind === 'shelf') {
    b.box(0, h / 2, -d * 0.457, w, h, 0.06, dark)
    for (const k of [-1, 1]) b.box(k * (w / 2 - 0.055), h / 2, 0, 0.111, h, d, oak)
    for (let j = 0; j <= 4; j++) {
      const yy = 0.114 + ((h - 0.157) * j) / 4
      b.box(0, yy, 0, w, 0.074, d, oak)
      if (j === 4) continue
      b.box(j % 2 ? 0.482 : -0.482, yy + 0.274, 0, 0.076, 0.52, d - 0.014, wood)
      for (let k = 0; k < 3; k++) {
        const xx = -1.029 + 1.017 * k
        if ((j + k) % 4 === 2) {
          b.box(xx, yy + 0.201, 0, 0.587, 0.316, 0.407, '#aa774a')
          b.box(xx, yy + 0.361, 0, 0.611, 0.059, 0.428, wood)
          b.box(xx, yy + 0.299, 0.219, 0.067, 0.119, 0.021, brassTone)
          continue
        }
        if (j * 2 + k === 3 || j * 2 + k === 6) {
          for (let m = 0; m < 6; m++) {
            const hh = 0.239 + Math.cos(m * 3.354) * 0.075 + 0.063
            b.box(
              xx + (m - 2.5) * 0.077,
              yy + 0.041 + hh / 2,
              0,
              0.069,
              hh,
              0.336,
              ['#52625b', '#735042', '#d9be86'][m % 3],
            )
          }
          continue
        }
        for (let m = 0; m < 3 + ((k + j) % 3); m++) {
          const yy0 = yy + 0.08 + m * 0.074
          b.box(xx, yy0, 0, 0.534, 0.067, 0.423, [rim, '#57635b', '#675349'][(j + k) % 3])
          b.box(xx, yy0, 0.214, 0.214, 0.042, 0.016, '#ddc397')
        }
      }
    }
    return
  }
  frame(b, w, d, h)
  if (kind === 'console') {
    for (const s of [-1, 1]) vessel(b, 'vase', s * 1.441, h, 0, china)
    b.box(0, h + 0.022, 0, 1.214, 0.044, 0.501, wood)
    b.pole(0, h + 0.091, 0, 0.341, 0.097, brassTone)
    b.sphere(0, h + 0.182, 0, 0.361, 0.207, 0.354, '#726048')
    b.pole(0, h + 0.277, 0, 0.274, 0.054, brassTone)
  } else if (kind === 'tea') {
    b.box(0, h + 0.029, 0, 1.169, 0.052, 0.567, '#693f24')
    b.add(vessels.teapot, 0, h + 0.055, -0.041, 1, 1, 1, glaze, 0, 0.461, 0, new T.Color('#c66840'))
    b.add(handle, -0.141, h + 0.183, -0.041, 1.138, 1, 1, '#995133')
    b.pole(0.153, h + 0.195, -0.041, 0.059, 0.133, '#995133', 0, -0.99)
    b.pole(0.212, h + 0.259, -0.041, 0.043, 0.065, '#a35a37', 0, -0.321)
    b.ao(0, -0.041, 0.494, 0.421, h + 0.057)
    for (const k of [-1, 1]) {
      b.box(0, h + 0.077, 0.265 * k, 1.169, 0.049, 0.037, rim)
      b.box(0.57 * k, h + 0.077, 0, 0.038, 0.048, 0.52, rim)
    }
    for (const s of [-1, 1]) vessel(b, 'bowl', 0.444 * s, h + 0.055, 0.067, china)
  } else if (kind === 'desk') {
    b.box(-0.143, h + 0.019, 0, 1.148, 0.024, 0.649, '#dac499')
    for (const s of [-1, 1]) b.pole(-0.143 + 0.583 * s, h + 0.073, 0, 0.119, 0.726, '#ead3a6', half)
    b.pole(0.879, h + 0.139, 0, 0.193, 0.278, rim)
    for (let j = -2; j <= 2; j++)
      b.box(0.879 + j * 0.032, h + 0.345, 0, 0.018, 0.363, 0.015, straw, 0, 0, -0.083 * j)
    b.box(-0.995, h + 0.049, 0.01, 0.316, 0.096, 0.245, ink)
  }
}
const brassTone = '#b39255'

const boards = new T.MeshStandardMaterial({
  map: canvas(1024, 512, (g) => {
    const random = rng(1853)
    g.fillStyle = '#372319'
    g.fillRect(0, 0, 1024, 512)
    for (let j = 0; j < 32; j++)
      for (let k = -1; k < 3; k++) {
        const x = k * 392 + ((j * 117) % 392)
        g.fillStyle = ['#986847', '#795139', '#885b3f', '#90654b'][Math.floor(random() * 4)]
        g.fillRect(x, j * 16, 391, 15)
        for (let i = 0; i < 35; i++) {
          g.fillStyle = random() < 0.55 ? '#44332a22' : '#ffc8861d'
          g.fillRect(x + 258 * random(), j * 16 + 15 * random(), 25 + 96 * random(), random() + 0.22)
        }
      }
  }),
  roughness: 0.79,
})
const spill = new T.MeshBasicMaterial({
  map: canvas(128, 128, (g) => {
    const glow = g.createRadialGradient(64, 64, 1, 64, 64, 63)
    glow.addColorStop(0, '#ffb56943')
    glow.addColorStop(1, '#ffb56900')
    g.fillStyle = glow
    g.fillRect(0, 0, 128, 128)
  }),
  depthWrite: false,
  transparent: true,
  blending: T.AdditiveBlending,
})
function room(b: Batch, rear: boolean) {
  const width = rear ? 13.596 : 8.424,
    depth = rear ? 7.389 : 7.868,
    z = rear ? -14.1055 : 0,
    y = rear ? rearFloor : middleFloor
  b.box(0, (0.133 + y) / 2, z, width, y - 0.133, depth, wood)
  b.ground(0, y + 0.001, z, width, depth, boards)
  for (const s of [-1, 1]) {
    const zz = z + s * depth * 0.5
    if (!rear || s > 0) b.box(0, y - 0.032, zz, 4.527, 0.079, 0.225, stone)
    b.box(s * 2.381, 2.979, z, 0.207, 0.295, depth, oak)
    b.box(s * (width * 0.5 - 0.054), 0.634, z, 0.102, 0.952, depth, oak)
    b.box(s * (width * 0.5 - 0.075), 1.131, z, 0.166, 0.061, depth, rim)
    b.ground(s * (rear ? 3.674 : 3.153), y + 0.004, rear ? -14.723 : 0.303, 4.651, 5.321, spill)
    if (!rear) {
      b.box(4.153 * s, 2.177, 0.01, 0.131, 0.795, 2.336, oak)
      b.panel(
        4.081 * s,
        2.177,
        0.01,
        2.158,
        0.643,
        sign(s < 0 ? '木梁修补' : '灰浆勾缝', '#4e3725', '#efcf97', 3.4, '500'),
        -s * half,
      )
    }
  }
  for (let j = -4; j <= 4; j++) {
    b.box(0, 3.062, z + j * 0.787, width, 0.163, 0.129, j % 2 ? wood : oak)
  }
}
export function chengRooms(b: Batch) {
  const start = b.parent.clone()
  room(b, false)
  room(b, true)
  for (const p of pieces) {
    const [, x, z] = p
    b.parent.copy(start).multiply(new T.Matrix4().makeTranslation(x, base(z), z))
    display(b, p)
  }
  b.parent.copy(start)
  b.ground(0, rearFloor + 0.005, -14.17, 5.413, 6.49, spill)
  b.box(0, 1.676, -17.743, 4.774, 2.942, 0.099, oak)
  for (const s of [-1, 1]) {
    b.box(s * 2.286, 1.657, -17.66, 0.144, 2.961, 0.151, rim)
    for (let k = 0; k < 4; k++) {
      const x = s * (0.907 + k * 0.343)
      b.box(x, 1.994, -17.677, 0.314, 1.815, 0.062, dark)
      b.box(x, 1.994, -17.633, 0.261, 1.739, 0.042, wood)
    }
    for (const z of [-15.23, -10.411, 3.934, -3.934])
      b.ao(s * 2.381, z, 1.299, 1.069, (z < -10 ? rearFloor : middleFloor) + 0.006)
    b.box(0, 2.093 + s * 0.873, -17.577, 1.456, 0.059, 0.071, brassTone)
  }
  b.panel(0, 2.093, -17.59, 1.162, 1.744, scroll)
  for (const z of [11.016, 12.803, 14.589, 16.125]) {
    b.box(0, 2.937, z, 2.896, 0.119, 0.162, wood)
    for (const s of [-1, 1]) b.box(s * 1.393, 1.567, z - 0.531, 0.154, 2.854, 0.147, wood)
  }
  for (const z of [-7.327, 7.327]) {
    for (const s of [-1, 1]) {
      b.ground(s * 3.414, 0.139, z, 1.649, 6.643, spill)
      for (let i = 0; i < 4; i++)
        b.box(s * 3.083, 0.157, z + 0.316 + i * 0.12, 0.14, 0.005, 0.058, dark)
    }
  }
}
