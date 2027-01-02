import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng, wall, sign, night, light, tile } from '../world/materials'
import { type Landmark, type LocalBox } from './landmarkShapes'
import { oak, slate } from './lizeMaterials'
import { chengRooms, roomBoxes } from './chengRooms'

const timber = '#4b2c20',
  deep = '#38241d',
  red = '#795139',
  stone = '#736a5c',
  grey = '#565554'
const boxes: LocalBox[] = [...roomBoxes, [0, -17.94, 13.956, 0.28, 7.8]]
const doorRing = new T.TorusGeometry(0.089, 0.014, 6, 20)
const pier = new T.LatheGeometry(
  [
    [0.19, 0],
    [0.197, 0.089],
    [0.157, 0.127],
    [0.194, 0.199],
    [0.189, 0.253],
    [0.158, 0.31],
    [0.16, 0.343],
  ].map(([x, y]) => new T.Vector2(x, y)),
  12,
)
const hood = new T.LatheGeometry(
  [
    [0.091, 0],
    [0.219, 0.052],
    [0.267, 0.234],
    [0.224, 0.445],
    [0.105, 0.54],
  ].map(([x, y]) => new T.Vector2(x, y)),
  14,
)
const r = rng(185)
const paint = canvas(768, 1024, (g) => {
  g.fillStyle = '#dfd9c9'
  g.fillRect(0, 0, 768, 1024)
  for (let i = 0; i < 18500; i++) {
    g.fillStyle = r() < 0.4 ? '#795f4112' : '#fffefa28'
    g.fillRect(768 * r(), 1024 * r(), 3 + 19 * r(), 1 + 29 * r())
  }
  for (let i = 0; i < 260; i++) {
    const x = 768 * r(),
      y = 1024 * r()
    g.fillStyle = '#3532260f'
    for (let j = 0; j < 18; j++) {
      g.fillRect(x + (r() + r() - 1) * 21, y + 168 * r(), 1 + 12 * r(), 4 + 29 * r())
    }
  }
  for (let i = 0; i < 7; i++)
    for (let j = -1; j < 12; j++) {
      const x = j * 68 + (i % 2) * 34,
        y = 1024 - i * 19 - 19
      g.fillStyle = ['#80766a', '#706d67', '#80756a', '#696866'][Math.floor(r() * 4)]
      g.fillRect(x, y, 67, 18)
    }
  const shadow = g.createLinearGradient(0, 0, 0, 1024)
  shadow.addColorStop(0, '#281c15bd')
  shadow.addColorStop(0.12, '#45352108')
  shadow.addColorStop(0.78, '#4b413303')
  shadow.addColorStop(1, '#322e29c4')
  g.fillStyle = shadow
  g.fillRect(0, 0, 768, 1024)
})
const lime = new T.MeshStandardMaterial({
  map: paint,
  bumpMap: paint,
  bumpScale: 0.022,
  roughness: 0.94,
})
const lattice = canvas(512, 768, (g) => {
  g.fillStyle = '#442f23'
  g.fillRect(0, 0, 512, 768)
  const glow = g.createRadialGradient(251, 342, 43, 251, 342, 319)
  glow.addColorStop(0, '#cdb394')
  glow.addColorStop(1, '#807461')
  g.fillStyle = glow
  g.fillRect(19, 18, 474, 732)
  g.lineWidth = 13
  g.strokeStyle = '#593925'
  for (let j = 0; j <= 6; j++)
    for (let i = 0; i <= 4; i++) {
      const x = i * 116 + 24,
        y = j * 120 + 24
      g.strokeRect(x - 27, y - 28, 54, 56)
      g.beginPath()
      g.moveTo(x + 27, y)
      g.lineTo(x + 89, y)
      g.moveTo(x, y + 28)
      g.lineTo(x, y + 92)
      g.stroke()
    }
  g.strokeStyle = '#4c3328'
  g.lineWidth = 24
  g.strokeRect(19, 18, 474, 732)
})
const paper = new T.MeshStandardMaterial({
  map: lattice,
  emissiveMap: lattice,
  emissive: '#e3a252',
  emissiveIntensity: 0.045,
  roughness: 0.84,
})
const shade = new T.MeshStandardMaterial({
  color: '#ecc594',
  emissive: '#f3b45d',
  emissiveIntensity: 0.17,
})
night.push(paper, shade)
const notice = sign('程氏民居', '#5a4836', '#ecdbb5', 1.95, '500', '北门历史文化街区')
const address = sign('34', '#175579', '#e4e7dc', 1.33, 'bold', '新建巷')
const axis = [-6.301, -2.381, 2.381, 6.301]

for (const s of [-1, 1]) {
  boxes.push(
    [s * 1.399, 16.938, 0.158, 1.656, 2.972],
    [s * 4.341, 3.524, 3.742, 0.222, 2.96],
    [s * 3.163, -3.875, 2.071, 0.134, 3.1],
    [s * 6.955, -14.11, 0.326, 7.649, 7.8],
    [s * 4.617, -10.823, 4.364, 0.236, 3.1],
    [s * 2.381, -10.411, 0.391, 0.391, 6.56],
    [s * 2.381, -15.23, 0.391, 0.391, 6.56],
    [s * 4.153, 14.074, 5.668, 7.84, 7.6],
    [s * 5.698, 0.012, 2.974, 8.22, 7.7],
    [s * 2.381, 3.934, 0.391, 0.391, 6.56],
    [s * 2.381, -3.934, 0.391, 0.391, 6.56],
  )
  for (const z of [7.327, -7.327]) {
    boxes.push([s * 5.637, z, 2.687, 6.629, 6.9])
    for (const v of [-1.94, 0, 1.94]) boxes.push([s * 3.358, z + v, 0.342, 0.349, 6.66])
  }
}
boxes.push([-7.32, -10.94, 1.369, 14.02, 6.873])

// Tiled planes with the ridge along local X. Wing roofs use the same courses at 90°.
function roof(
  b: Batch,
  x: number,
  z: number,
  y: number,
  w: number,
  d: number,
  rise: number,
  turn = false,
) {
  const hyp = Math.hypot(d / 2, rise)
  const angle = Math.atan2(rise, d / 2)
  const geo = new T.PlaneGeometry(w, hyp)
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / 1.57, (uv.getY(i) * hyp) / 1.89)
  const a = turn ? Math.PI / 2 : 0
  for (const s of [-1, 1]) {
    const cx = x + (turn ? s * d * 0.25 : 0),
      cz = z + (turn ? 0 : s * d * 0.25)
    b.box(cx, y + rise * 0.5 - 0.096, cz, w, 0.147, hyp, deep, s * angle, a)
    b.add(geo, cx, y + rise * 0.5, cz, 1, 1, 1, slate, -Math.PI / 2 + s * angle, a)
    const n = Math.round(w / 0.198)
    b.box(
      x + (turn ? s * d * 0.5 : 0),
      y - 0.096,
      z + (turn ? 0 : s * d * 0.5),
      w,
      0.211,
      0.143,
      timber,
      0,
      a,
    )
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n - 0.5) * w
      b.pole(
        x + (turn ? s * d * 0.5 : k),
        y - 0.018,
        z + (turn ? k : s * d * 0.5),
        0.096,
        0.197,
        grey,
        turn ? 0 : Math.PI / 2,
        turn ? Math.PI / 2 : 0,
      )
    }
  }
  b.box(x, y + rise + 0.051, z, w + 0.125, 0.205, 0.241, grey, 0, a)
  b.box(x, y + rise + 0.162, z, w + 0.154, 0.072, 0.169, '#706f68', 0, a)
}
function column(b: Batch, x: number, z: number) {
  b.add(pier, x, 0.143, z, 1, 1, 1, stone)
  b.pole(x, 3.467, z, 0.281, 6.007, oak)
  b.pole(x, 0.521, z, 0.314, 0.073, deep)
  for (const h of [2.881, 5.917]) {
    b.box(x, h, z, 0.389, 0.182, 0.393, red)
    b.box(x, h + 0.171, z, 0.497, 0.168, 0.398, timber)
    for (const s of [-1, 1])
      b.box(x + s * 0.228, h - 0.16, z, 0.084, 0.619, 0.157, timber, 0, 0, -s * 0.891)
  }
}
function windowRow(b: Batch, x: number, y: number, z: number, w: number, n: number) {
  b.box(x, y, z, w, 1.526, 0.128, deep)
  const k = w / n
  for (let j = 0; j < n; j++) {
    const u = x + (j - (n - 1) / 2) * k
    b.panel(u, y, z + 0.071, k - 0.045, 1.39, paper)
    b.box(u + k * 0.5, y, z + 0.072, 0.049, 1.461, 0.075, oak)
  }
  for (const s of [-1, 1]) b.box(x, y + s * 0.768, z, w + 0.124, 0.093, 0.194, oak)
}
function leaf(b: Batch, x: number, z: number, width: number) {
  b.box(x, 1.552, z, width, 2.807, 0.134, deep)
  for (let i = 0; i < 4; i++) {
    const u = x + ((i - 1.5) * width) / 4
    b.panel(u, 1.996, z - 0.071, width / 4 - 0.054, 1.389, paper, Math.PI)
    b.box(u, 0.708, z - 0.081, width / 4 - 0.076, 0.924, 0.046, oak)
    b.box(u, 0.691, z + 0.07, width / 4 - 0.034, 1.073, 0.082, oak)
    b.box(u, 0.697, z + 0.116, width / 4 - 0.149, 0.823, 0.041, timber)
    b.box(u, 0.71, z + 0.142, width / 4 - 0.226, 0.698, 0.026, oak)
  }
  windowRow(b, x, 1.997, z + 0.086, width, 4)
}
function balustrade(b: Batch, x: number, y: number, z: number, w: number, turn = false) {
  const a = turn ? Math.PI / 2 : 0
  const at = (u: number, h: number, ww: number, hh: number, t: string) => {
    b.box(x + (turn ? 0 : u), y + h, z + (turn ? u : 0), ww, hh, 0.08, t, 0, a)
  }
  for (const v of [0, 0.235, 0.843]) at(0, v, w, 0.081, timber)
  const n = Math.round(w / 0.511)
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * w
    at(u, 0.128, 0.071, 0.337, red)
    for (let j = 0; j < 2; j++) {
      const k = u + (((j - 0.5) * w) / n) * 0.49
      at(k, 0.548, 0.036, 0.541, red)
    }
  }
}
function gallery(b: Batch, s: number, z: number) {
  b.box(s * 5.633, 3.271, z, 2.724, 6.291, 6.941, lime)
  b.box(s * 4.463, 3.238, z, 2.583, 0.28, 6.811, timber)
  for (const t of [-1.94, 0, 1.94]) column(b, s * 3.358, z + t)
  for (const h of [1.98, 4.989])
    for (const t of [-2.32, 0, 2.32]) {
      b.box(s * 4.237, h, z + t, 0.116, 1.613, 1.768, oak)
      for (const j of [-1, 1])
        b.panel(s * 4.166, h, z + t + j * 0.403, 0.789, 1.438, paper, (-s * Math.PI) / 2)
    }
  balustrade(b, s * 3.338, 3.428, z, 6.828, true)
  b.box(s * 3.358, 6.133, z, 0.247, 0.295, 6.941, oak)
  b.box(s * 3.174, 3.228, z, 0.14, 0.118, 6.931, red)
  b.box(s * 3.4, 3.049, z, 0.067, 0.055, 4.34, light)
  roof(b, s * 5.063, z, 6.389, 6.988, 4.436, 0.782, true)
}
function gable(b: Batch, s: number, x: number, z: number, d: number, h: number) {
  for (let j = -2; j <= 2; j++) {
    const y = h - Math.abs(j) * 0.488
    const p = z + (j * d) / 5
    b.box(x * s, (y + 0.133) * 0.5, p, 0.326, y - 0.133, d / 5 + 0.008, lime)
    b.box(x * s, y, p, 0.421, 0.154, d / 5 + 0.033, stone)
    b.box(x * s, y + 0.141, p, 0.558, 0.129, d / 5 + 0.186, grey)
    b.box(x * s, y + 0.209, p + (0.383 * (j < 0 ? -1 : 1) * d) / 5, 0.395, 0.168, 0.174, grey)
  }
}
function hall(b: Batch, z: number, pass: boolean) {
  const front = pass ? 3.934 : -10.411
  for (const x of axis) column(b, x, front)
  for (let i = 0; i < 3; i++) {
    const x = (axis[i] + axis[i + 1]) / 2,
      w = axis[i + 1] - axis[i]
    if (i !== 1) leaf(b, x, front - 0.452, w - 0.178)
    windowRow(b, x, 4.993, front - 0.602, w - 0.302, 6)
    balustrade(b, x, 3.429, front + 0.004, w - 0.07)
  }
  for (const h of [3.192, 6.195]) {
    b.box(0, h, front, 13.654, 0.371, 0.29, oak)
    b.box(0, h - 0.168, front + 0.125, 13.594, 0.077, 0.183, red)
  }
  const d = pass ? 8.217 : 7.649
  b.box(0, 4.712, z, 13.564, 3.064, d - 1.69, oak)
  b.box(0, 3.258, z, 13.621, 0.228, d, timber)
  for (const s of [-1, 1]) {
    if (pass) {
      column(b, s * 2.381, -3.934)
      b.box(s * 5.639, 1.645, 0, 2.86, 3.012, 8.204, lime)
      b.box(s * 3.163, 1.623, -3.875, 2.071, 2.945, 0.134, oak)
      for (let i = -1; i < 2; i++) {
        for (const d of [-1, 1])
          b.panel(
            s * 3.163 + 0.642 * i,
            1.95,
            -3.875 + d * 0.076,
            0.598,
            1.495,
            paper,
            d === 1 ? 0 : Math.PI,
          )
      }
    }
    gable(b, s, 6.955, z, d, 8.478)
  }
  if (!pass) {
    b.box(0, 1.624, -17.94, 13.876, 3.06, 0.28, lime)
    for (const s of [-1, 1]) {
      column(b, s * 2.381, -15.23)
      b.box(s * 6.523, 1.632, -10.863, 0.627, 3, 0.156, lime)
      if (s < 0) windowRow(b, s * 4.434, 1.994, -17.748, 3.1, 5)
      b.box(s * 6.751, 1.976, -13.821, 0.107, 1.728, 3.019, oak)
      for (let k = -1.5; k <= 1.5; k++)
        b.panel(s * 6.688, 1.976, -13.821 + k * 0.717, 0.681, 1.586, paper, (-s * Math.PI) / 2)
      lamp(b, s * 3.674, -14.723, 2.697)
    }
  } else b.box(0, 3.187, -3.944, 13.594, 0.286, 0.277, oak)
  roof(b, 0, z, 6.447, 13.885, pass ? 9.295 : 8.38, 1.639)
}
function lamp(b: Batch, x: number, z: number, h: number) {
  b.pole(x, h + 0.186, z, 0.029, 0.44, deep)
  b.add(hood, x, h - 0.442, z, 1, 1, 1, shade)
  for (let j = 0; j < 7; j++) {
    const a = (j * Math.PI * 2) / 7
    for (const s of [-1, 1]) {
      b.box(
        x + 0.244 * Math.sin(a),
        h - 0.198 + s * 0.108,
        z + 0.244 * Math.cos(a),
        0.015,
        0.227,
        0.015,
        timber,
        -s * 0.272,
        a,
      )
    }
  }
  for (const y of [h + 0.096, h - 0.43]) b.pole(x, y, z, 0.251, 0.082, timber)
  b.pole(x, h - 0.542, z, 0.066, 0.224, red)
}
function lane(b: Batch) {
  for (const s of [-1, 1]) {
    gable(b, s, 6.955, 14.14, 7.674, 8.378)
    b.box(s * 4.229, 1.652, 14.046, 5.516, 3.052, 7.744, lime)
    b.box(s * 4.117, 4.809, 14.08, 5.719, 3.239, 7.643, lime)
    b.box(s * 1.494, 1.631, 17.917, 0.234, 3.008, 0.314, stone)
    b.box(s * 1.399, 1.58, 16.938, 0.158, 2.812, 1.656, oak)
    for (const y of [0.618, 1.529, 2.57]) {
      b.box(s * 1.309, y, 16.929, 0.055, 0.117, 1.599, deep)
      for (let i = -2; i <= 2; i++)
        b.sphere(s * 1.266, y, 16.936 + i * 0.297, 0.065, 0.071, 0.071, '#aa9161')
    }
    for (const z of [11.46, 14.13]) {
      b.box(s * 1.425, 1.916, z, 0.108, 1.571, 1.942, oak)
      for (const k of [-1, 1])
        b.panel(s * 1.363, 1.916, z + k * 0.45, 0.842, 1.422, paper, (-s * Math.PI) / 2)
    }
    b.add(doorRing, s * 1.247, 1.44, 16.288, 1, 1, 1, '#b59961', 0, Math.PI / 2)
    windowRow(b, s * 4.445, 4.829, 17.918, 2.331, 3)
    b.box(s * 4.445, 2.114, 17.945, 1.608, 1.401, 0.096, stone)
    b.box(s * 4.445, 2.114, 18.01, 1.435, 1.237, 0.061, deep)
    for (let i = -3; i <= 3; i++) b.box(s * 4.445 + i * 0.192, 2.114, 18.07, 0.046, 1.248, 0.042, stone)
    b.box(s * 4.445, 2.834, 17.993, 1.808, 0.113, 0.264, grey)
    for (let k = 0; k < 5; k++)
      b.box(s * 4.445 + (k - 2) * 0.985, 0.516, 17.926, 0.973, 0.758, 0.092, k % 2 ? stone : '#817567')
    windowRow(b, s * 4.432, 1.962, 10.186, 3.029, 4)
    for (let i = -1.5; i <= 1.5; i++)
      b.panel(s * 4.432 + 0.756 * i, 1.962, 10.109, 0.706, 1.39, paper, Math.PI)
    lamp(b, s * 1.787, 18.178, 3.07)
  }
  b.box(0, 4.788, 14.04, 2.69, 3.329, 7.61, oak)
  b.box(0, 3.101, 14.05, 3.399, 0.219, 7.742, oak)
  b.box(0, 3.089, 17.954, 3.373, 0.274, 0.325, stone)
  b.box(0, 3.312, 18.057, 4.193, 0.146, 0.565, timber)
  b.box(0, 3.481, 17.958, 4.323, 0.151, 0.937, slate, 0.19)
  b.box(0, 3.464, 18.405, 4.411, 0.083, 0.095, grey)
  b.box(0, 5.169, 17.86, 4.729, 2.31, 0.157, oak)
  windowRow(b, 0, 5.045, 17.959, 4.253, 6)
  balustrade(b, 0, 3.817, 18.297, 4.557)
  b.box(0, 3.738, 18.111, 4.701, 0.129, 0.52, timber)
  for (const s of [-1, 1]) {
    b.box(2.268 * s, 4.901, 18.189, 0.116, 2.428, 0.125, oak)
    b.box(2.268 * s, 3.519, 18.133, 0.126, 0.723, 0.135, timber, -0.68)
  }
  b.panel(2.741, 1.709, 17.94, 1.041, 0.535, notice)
  b.panel(-2.112, 2.138, 17.94, 0.493, 0.371, address)
  b.box(0, 6.199, 17.964, 13.831, 0.295, 0.221, timber)
  roof(b, 0, 14.049, 6.395, 13.716, 8.674, 1.593)
}
export const cheng: Landmark = {
  w: 17.4,
  d: 36.8,
  h: 8.9,
  boxes,
  build(b) {
    b.ground(0, 0.133, 0, 14.189, 36.715, tile, 3.664)
    for (const z of [-7.327, 7.327]) {
      for (const s of [-1, 1]) {
        gallery(b, s, z)
        b.box(3.083 * s, 0.146, z, 0.153, 0.018, 5.739, stone)
        b.box(0, 0.145, z + s * 2.709, 6.319, 0.017, 0.146, stone)
        lamp(b, s * 1.685, z - 3.032, 2.726)
        b.box(s * 1.685, 3.026, z - 3.331, 0.129, 0.117, 0.821, timber)
      }
    }
    hall(b, 0, true)
    hall(b, -14.11, false)
    b.box(-7.642, 2.689, -10.956, 1.553, 5.123, 14.141, lime)
    roof(b, -7.512, -10.959, 5.354, 14.342, 2.087, 0.639, true)
    lane(b)
    lamp(b, 0, 12.803, 2.766)
    for (const s of [-1, 1]) lamp(b, s * 3.153, s * 1.416, 2.742)
    chengRooms(b)
  },
}
