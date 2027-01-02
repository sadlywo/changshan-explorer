import * as T from 'three'
import { type Batch } from '../world/batch'
import { canvas, rng, light } from '../world/materials'
import { type LocalBox, rail, lantern, courses } from './landmarkShapes'
import { finishes } from './heritageMaterials'
import { crossHalf, crossZ, rearDoor, rearHalf } from './heritageFloor'
import { plaster } from './facadeAtlas'

const left = crossZ - crossHalf,
  right = crossZ + crossHalf
const doors = [-1, 1],
  wood = '#663d26',
  walnut = '#452c1b',
  sand = '#98816c',
  charcoal = '#37332f'
const outer = 10.714
const wall = (a: number, b: number, back: number, front: number, h = 6): LocalBox => [
  (a + b) / 2,
  (back + front) / 2,
  b - a,
  front - back,
  h,
]
// Ground-level walls, shared between rendering, exported models and physics.
// The original roofs and upstairs volumes span the new openings.
export const roomWalls: LocalBox[] = [
  wall(-outer, -5.32, -7.87, left),
  wall(-outer, -5.32, right, 9.22),
  wall(5.32, outer, -8, 1.64),
  wall(5.32, outer, 8.91, 10.36),
  wall(10.527, outer, 1.64, 8.91),
  wall(5.32, 5.49, 1.64, left),
  wall(5.32, 5.49, right, 8.91),
  wall(-5.14, 5.14, -11.406, -11.241),
  wall(-rearDoor + rearHalf, rearDoor - rearHalf, -7.212, -7.028),
]
for (const s of doors) {
  for (const [a, b] of [
    [-7.492, left],
    [right, 6.355],
  ])
    roomWalls.push([s * 4.247, (a + b) / 2, 2.176, b - a, 6.09])
  const start = rearDoor + rearHalf
  roomWalls.push([(s * (5.14 + start)) / 2, -7.122, 5.14 - start, 0.184, 6.07])
}
const range: LocalBox = [8.06, 2.404, 3.382, 1.45, 1.07]
const rack: LocalBox = [10.036, 5.384, 0.937, 2.334, 2.42]
const table: LocalBox = [7.42, 7.167, 2.466, 1.068, 1.03]
const desk: LocalBox = [0, -9.938, 3.16, 1.02, 1.02]
const bookcase: LocalBox = [-4.538, -9.613, 0.85, 2.68, 2.47]
const chairs: LocalBox[] = [
  [2.87, -9.99, 0.65, 0.61, 1.19],
  [3.875, -8.63, 0.628, 0.65, 1.21],
]
const sideTable: LocalBox = [3.769, -10.061, 1.008, 0.9, 0.85]
export const roomBoxes: LocalBox[] = [
  range,
  rack,
  table,
  desk,
  bookcase,
  [6, 2.452, 0.723, 0.741, 0.914],
  [9.737, 7.76, 0.86, 0.86, 1.08],
  ...chairs,
  sideTable,
  [-2.769, -10.434, 0.79, 0.621, 1.331],
]
const pot = new T.CylinderGeometry(0.5, 0.354, 1, 18)
const loop = new T.TorusGeometry(0.5, 0.043, 6, 28)
const plank = '#925433',
  reed = '#c89d63'
const dish = new T.LatheGeometry(
  [
    [0, 0.008],
    [0.221, 0.008],
    [0.294, 0.092],
    [0.427, 0.195],
    [0.5, 0.401],
    [0.478, 0.431],
    [0.449, 0.39],
    [0.374, 0.206],
    [0.24, 0.07],
    [0.129, 0.043],
    [0, 0.042],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const clay = new T.LatheGeometry(
  [
    [0, 0.008],
    [0.281, 0.008],
    [0.384, 0.142],
    [0.49, 0.554],
    [0.48, 0.71],
    [0.367, 0.908],
    [0.326, 0.92],
    [0.313, 1],
    [0.341, 1],
    [0.342, 1.027],
    [0.298, 1.027],
    [0.285, 0.981],
    [0.259, 0.91],
    [0, 0.837],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)

function jar(b: Batch, x: number, y: number, z: number, w: number, h: number, col: string, lid = true) {
  b.add(clay, x, y, z, w, h, w, col)
  b.pole(x, y + 0.936 * h, z, 0.594 * w, 0.018, '#302217')
  if (lid) {
    b.pole(x, y + h * 1.048, z, 0.738 * w, 0.075 * h, reed)
    b.sphere(x, y + h * 1.103, z, 0.144 * w, 0.107 * h, 0.164 * w, wood)
  }
  b.ao(x, z, w * 1.34, w * 1.41, y + 0.004)
}
function timberTable(b: Batch, [x, z, w, d, h]: LocalBox) {
  const { wood: grain } = finishes()
  b.box(x, h - 0.046, z, w, 0.092, d, grain)
  b.box(x, h - 0.125, z, w - 0.138, 0.111, d - 0.098, wood)
  for (const s of doors) {
    const u = x + s * (w / 2 - 0.138)
    b.box(u, 0.397, z, 0.069, 0.062, d - 0.211, walnut)
    for (const t of doors) {
      const v = z + t * (d / 2 - 0.139)
      b.box(u, (h + 0.072) / 2, v, 0.097, h - 0.281, 0.102, grain)
      rail(b, [u, h - 0.43, v], [u - s * 0.29, h - 0.151, v], 0.055, plank, 0.083)
      b.box(u, 0.251, v, 0.137, 0.135, 0.136, walnut)
    }
  }
  b.ao(x, z, w * 1.41, d * 1.99, 0.203)
}
function beams(b: Batch, x: number, z: number, w: number, d: number, h: number, along = false) {
  const delta = along ? d : w
  const n = Math.floor(delta / 0.47)
  for (let i = 0; i < n; i++) {
    const a = delta * ((i + 0.5) / n - 0.5)
    b.box(
      x + (along ? 0 : a),
      h,
      z + (along ? a : 0),
      along ? w : 0.099,
      0.119,
      along ? 0.097 : d,
      i % 3 === 0 ? walnut : wood,
    )
  }
}
function floor(b: Batch, x: number, z: number, w: number, d: number) {
  const n = Math.ceil(d / 0.69)
  b.box(x, 0.145, z, w, 0.081, d, '#6c5444')
  for (let j = 0; j < n; j++) {
    const span = Math.ceil(w / 0.818)
    for (let i = 0; i < span; i++) {
      b.box(
        x + w * ((i + 0.5) / span - 0.5),
        0.176,
        z + d * ((j + 0.5) / n - 0.5),
        w / span - 0.009,
        0.03,
        d / n - 0.011,
        ['#94786a', '#ad8d72', '#a88673', '#b1977e'][(7 * j + i * 5 + Math.floor(j * 0.5)) % 4],
      )
    }
  }
}
function kitchen(b: Batch) {
  const { wood: grain, lattice } = finishes()
  floor(b, 8.02, 5.28, 5.128, 7.32)
  beams(b, 8.02, 5.28, 5.128, 7.32, 2.65, true)
  // Double cast-iron stove. Two flue collars, fire openings and a bamboo steamer.
  const [x, z, w, d, h] = range
  b.box(x, 0.594, z, w, 0.81, d, plaster(), 0, 0, 0, '#a8947e')
  b.box(x, h - 0.05, z, w + 0.06, 0.115, d + 0.07, '#59524b')
  b.box(x, 1.318, 1.732, w, 0.512, 0.129, '#7c6252')
  for (let i = 0; i < 14; i++) {
    const u = x + (i - 6.5) * 0.236
    b.box(u, 1.303, 1.813, 0.23, 0.417, 0.063, i % 3 ? '#d5ded4' : '#b9cfc6')
    b.box(u, 1.325, 1.853, 0.227, 0.024, 0.037, '#647f80')
  }
  for (const s of doors) {
    const u = x + s * 0.818
    b.pole(u, h + 0.029, z, 0.979, 0.045, charcoal)
    b.add(dish, u, h - 0.157, z, 1.01, 0.581, 1.01, '#292c28')
    for (const k of doors)
      b.add(loop, u + k * 0.531, h + 0.127, z, 0.166, 0.102, 0.176, charcoal, Math.PI * 0.5)
    b.box(u, 0.539, z + 0.732, 0.621, 0.395, 0.039, '#4b3932')
    b.box(u, 0.511, z + 0.759, 0.516, 0.31, 0.027, '#1e1a19')
    b.box(u, 0.339, z + 0.824, 0.716, 0.084, 0.317, finishes().stone)
    for (let k = -1; k <= 1; k++)
      b.pole(
        u + k * 0.126,
        0.376 + Math.abs(k) * 0.039,
        z + 0.841,
        0.091,
        0.292,
        k ? '#72452d' : '#98694d',
        Math.PI / 2 - 0.16,
        s * 0.114,
      )
    b.ao(u, z + 0.787, 0.941, 0.444, 0.204)
    if (s === 1) {
      for (let tier = 0; tier < 3; tier++) {
        const y = h + 0.177 + tier * 0.162
        b.pole(u, y, z, 0.729, 0.163, tier % 2 ? '#b58652' : '#cf9f67')
        for (const a of [-0.065, 0.064]) b.pole(u, y + a, z, 0.749, 0.016, '#83552a')
      }
      b.pole(u, h + 0.619, z, 0.771, 0.078, reed)
      b.add(loop, u, h + 0.687, z, 0.149, 0.131, 0.187, wood)
    } else {
      b.add(pot, u, h + 0.123, z, 0.883, 0.093, 0.883, wood, Math.PI)
      b.pole(u, h + 0.198, z, 0.714, 0.06, '#b68552')
      b.box(u, h + 0.245, z, 0.097, 0.065, 0.286, walnut)
    }
  }
  for (const s of doors) {
    const u = 8.6 + s * 0.701
    b.pole(u, 2.345, 2.303, 0.043, 0.378, '#544333')
    b.box(u, 2.555, 2.171, 0.062, 0.064, 0.396, wood)
  }
  b.box(x, 2.31, 1.893, 1.861, 0.493, 0.376, '#766054')
  b.box(x, 2.177, 2.044, 3.436, 0.15, 0.692, walnut)
  for (let i = 0; i < 4; i++)
    jar(b, 6.903 + i * 0.281, 2.259, 2.166, 0.186, 0.227 + i * 0.02, i % 2 ? '#7c613d' : '#927556')
  b.box(8.842, 2.213, 2.474, 1.163, 0.054, 0.061, '#bc9752')
  for (let i = 0; i < 4; i++) {
    const u = 8.401 + i * 0.282
    b.pole(u, 1.971, 2.478, 0.027, 0.461, i === 2 ? wood : charcoal)
    if (i !== 2) b.add(dish, u, 1.714, 2.496, 0.184, 0.126, 0.184, '#737266', Math.PI / 2)
    else b.box(u, 1.748, 2.478, 0.156, 0.144, 0.048, wood)
  }
  jar(b, 6, 0.192, 2.452, 0.709, 0.712, '#60443a', false)
  jar(b, 9.737, 0.192, 7.76, 0.858, 0.818, '#745538')
  timberTable(b, table)
  const y = table[4]
  b.pole(7.167, y + 0.049, 7.17, 0.724, 0.087, '#ca915e')
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const u = 7.17 + j * 0.196,
        v = 7.164 + i * 0.173
      b.sphere(u, y + 0.144, v, 0.148, 0.111, 0.151, '#f7e7c6')
      b.sphere(u, y + 0.196, v, 0.056, 0.022, 0.056, '#decea9')
    }
  b.pole(7.181, y + 0.102, 7.537, 0.057, 0.79, wood, 0, Math.PI / 2)
  b.add(dish, 8.073, y + 0.007, 7.041, 0.56, 0.433, 0.56, '#8fa8a8')
  b.pole(8.073, y + 0.124, 7.041, 0.404, 0.013, '#eddbb9')
  jar(b, 6.486, y, 7.05, 0.283, 0.297, '#304949')
  const [rx, rz, rw, rd, rh] = rack
  for (const i of doors) {
    b.box(rx, 0.5 * rh + 0.1, rz + i * (rd * 0.5 - 0.06), rw, rh - 0.2, 0.104, grain)
    b.box(8.311 + i * 1.453, 1.788, 8.873, 0.123, 1.559, 0.177, wood)
  }
  b.box(10.432, 1.29, rz, 0.084, 2.211, rd, walnut)
  for (let i = 0; i < 5; i++) {
    const h = 0.284 + i * 0.522
    b.box(rx, h - 0.034, rz, rw, 0.064, rd, wood)
    if (i < 4)
      for (let j = 0; j < 4; j++) {
        const v = rz + (j - 1.5) * 0.487
        if (i % 2 === 0) jar(b, 9.957, h, v, 0.316, 0.314 + 0.022 * j, j % 2 ? '#664332' : '#98765c')
        else
          for (let k = 0; k <= j + 1; k++)
            b.add(dish, 9.917, h + 0.052 * k, v, 0.354, 0.326, 0.354, i === 1 ? '#739795' : '#d7d2b2')
      }
  }
  for (let i = 0; i < 6; i++) {
    const x = 8.311 + 0.47 * (i - 2.5)
    b.panel(x, 1.762, 8.839, 0.454, 1.389, lattice, Math.PI)
    b.box(x + 0.229, 1.758, 8.802, 0.044, 1.411, 0.076, wood)
  }
  for (const y of [1.014, 2.508]) b.box(8.31, y, 8.812, 3.13, 0.119, 0.16, grain)
  b.ao(8.16, 2.384, 4.591, 2.501, 0.204)
  b.ao(10.075, 5.384, 1.947, 3.513, 0.203)
  lantern(b, 7.427, 2.315, 5.626, 0.277, '#e9c18a')
}

// Ink painting generated here, independent of all reference photographs.
function landscapeScroll() {
  const map = canvas(480, 780, (g) => {
    const r = rng(1701)
    g.fillStyle = '#eee0be'
    g.fillRect(0, 0, 480, 780)
    for (let j = 0; j < 7; j++) {
      const y = 238 + j * 54
      g.fillStyle = 'rgba(48,71,68,' + (0.078 + j * 0.022) + ')'
      g.beginPath()
      g.moveTo(0, y)
      for (let i = 0; i <= 58; i++) {
        const w = (i * 480) / 58
        g.lineTo(w, y + Math.sin(i * 0.12 + j) * 61 + Math.sin(i * 0.255 + j * 4) * 39 - 7 * r())
      }
      g.lineTo(480, y + 131)
      g.lineTo(0, y + 131)
      g.fill()
    }
    g.strokeStyle = '#253936'
    for (let t = 0; t < 4; t++) {
      let x = t * 55 - 26,
        y = 796
      for (let n = 0; n < 10; n++) {
        const dx = 12 + r() * 18,
          dy = 61 + r() * 28
        g.lineWidth = 9 - 0.712 * n
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + dx, y - dy + 3)
        g.stroke()
        x += dx
        y -= dy
        if (n < 2 || r() < 0.29) continue
        for (let j = 0; j < 5; j++) {
          const a = r() * Math.PI * 2
          g.beginPath()
          g.ellipse(
            x + Math.cos(a) * 41,
            y + Math.sin(a) * 28,
            38 + r() * 17,
            5 + r() * 4,
            a,
            0,
            Math.PI * 2,
          )
          g.fillStyle = r() > 0.5 ? '#203731be' : '#385044aa'
          g.fill()
        }
      }
    }
    g.fillStyle = '#a44731'
    g.fillRect(389, 124, 26, 31)
    g.font = '36px KaiTi'
    g.fillStyle = '#393630'
    g.fillText('清', 379, 67)
    g.fillText('風', 379, 106)
  })
  return new T.MeshStandardMaterial({ map, roughness: 1 })
}
let scroll: T.Material | undefined
function rearRoom(b: Batch) {
  const { wood: grain, lattice } = finishes()
  floor(b, 0, -9.17, 10.26, 4.25)
  beams(b, 0, -9.163, 10.29, 4.21, 2.938)
  for (const x of [-3.815, 0, 3.815]) {
    const width = x === 0 ? 2.08 : 2.16
    for (let i = -1; i <= 1; i++) {
      b.panel(x + (i * width) / 3, 1.772, -7.013, width / 3 - 0.037, 1.524, lattice)
      b.panel(x + (i * width) / 3, 1.772, -7.234, width / 3 - 0.037, 1.524, lattice, Math.PI)
      b.box(x + ((i - 0.5) * width) / 3, 1.668, -7.114, 0.059, 2.815, 0.302, wood)
    }
    for (const y of [0.367, 0.92, 2.641]) b.box(x, y, -7.117, width, 0.141, 0.32, wood)
  }
  for (const s of doors) {
    const xx = s * rearDoor
    for (const edge of doors) {
      const x = xx + edge * (rearHalf + 0.018)
      b.pole(x, 1.591, -7.135, 0.139, 2.859, walnut)
      b.box(x, 1.528, -7.507, 0.079, 2.579, 0.617, grain, 0, edge * 0.131)
    }
    b.box(xx, 2.858, -7.121, 1.871, 0.339, 0.274, wood)
    b.box(xx, 0.207, -7.108, 1.648, 0.057, 0.228, '#ad8056')
    b.ao(xx, -7.343, 2.68, 2.625, 0.201)
    b.box(1.463 * s, 1.671, -11.164, 0.142, 3.123, 0.194, walnut)
    b.panel(1.076 * s, 1.892, -11.124, 0.495, 1.762, lattice)
    b.box(s * 3.683, 0.582, -11.135, 3.107, 0.768, 0.184, grain)
    b.box(s * 3.683, 0.999, -11.116, 3.149, 0.069, 0.243, walnut)
    lantern(b, s * 3.025, 2.519, -8.746, 0.278, '#bd5832')
  }
  b.box(0, 1.886, -11.192, 1.273, 1.955, 0.096, '#7a593c')
  b.panel(0, 1.857, -11.136, 1.108, 1.789, (scroll ??= landscapeScroll()))
  for (const y of [0.909, 2.862]) b.pole(0, y, -11.117, 0.071, 1.452, wood, 0, Math.PI / 2)
  timberTable(b, desk)
  for (let j = 0; j < 3; j++) {
    const x = -0.357 + j * 0.229
    b.box(x, 1.03 + j * 0.005, -9.848, 0.513, 0.006, 0.575, '#e3d6b3', 0, -0.037 + j * 0.076)
  }
  b.pole(0.55, 1.046, -10.017, 0.247, 0.049, charcoal)
  b.pole(0.55, 1.077, -10.017, 0.196, 0.023, '#151814')
  b.pole(0.886, 1.137, -10.152, 0.149, 0.233, '#96734a')
  for (let i = 0; i < 6; i++) {
    const x = 0.886 + (i - 2.5) * 0.032
    b.pole(x, 1.326, -10.152, 0.016, 0.329 + i * 0.021, walnut, 0, (2.5 - i) * 0.09)
  }
  for (let s = 0; s < 4; s++) {
    const y = 1.051 + s * 0.066
    b.box(-1.142, y, -9.854, 0.433, 0.053, 0.562, '#cfb990')
    b.box(-1.142, y + 0.029, -9.854, 0.453, 0.014, 0.575, s % 2 ? '#435257' : '#4f3833')
    b.box(-1.032, y + 0.036, -9.834, 0.081, 0.005, 0.318, '#e2d7ad')
  }
  for (const x of [-3.12, 3.12]) {
    b.box(x, 1.879, -11.1, 2.012, 1.351, 0.192, walnut)
    for (let j = -1; j <= 1; j++) b.panel(x + j * 0.592, 1.891, -10.996, 0.551, 1.212, lattice)
  }
  for (let j = 0; j < 6; j++) {
    const y = 0.284 + j * 0.401
    b.box(-4.538, y, -9.613, 0.844, 0.05, 2.617, wood)
    if (j === 5) continue
    for (let i = 0; i < 13; i++) {
      const z = -10.709 + i * 0.183
      const h = 0.244 + 0.089 * Math.abs(Math.sin(j * 4 + i * 2))
      b.box(
        -4.479,
        y + h / 2 + 0.021,
        z,
        0.459,
        h,
        0.162,
        ['#384f52', '#595339', '#733f29', '#91673f'][(j * 3 + i) % 4],
      )
      b.box(-4.245, y + h * 0.615, z, 0.012, h * 0.537, 0.056, '#e7d3a7')
    }
  }
  for (const s of doors) b.box(-4.538, 1.321, -9.613 + 1.311 * s, 0.857, 2.248, 0.08, walnut)
  timberTable(b, sideTable)
  for (const [x, z, w, d] of chairs) {
    for (const s of doors) {
      for (const k of doors) b.box(x + s * w * 0.406, 0.43, z + k * d * 0.4, 0.067, 0.501, 0.067, wood)
      b.box(x + s * w * 0.405, 0.987, z - d * 0.397, 0.053, 0.67, 0.073, grain)
    }
    b.box(x, 1.306, z - d * 0.399, w, 0.081, 0.077, walnut)
    b.box(x, 0.672, z, w, 0.081, d, grain)
    b.box(x, 0.961, z - d * 0.391, 0.187, 0.512, 0.056, wood)
  }
  timberTable(b, [-2.769, -10.434, 0.79, 0.621, 0.903])
  jar(b, -2.769, 0.904, -10.434, 0.362, 0.446, '#8eab9a', false)
  for (let i = -2; i < 3; i++) {
    const u = -2.769 + i * 0.18
    rail(b, [-2.769, 1.294, -10.434], [u, 1.812 + i * 0.08, -10.49], 0.017, '#536032')
    b.sphere(u, 1.806 + i * 0.08, -10.49, 0.113, 0.091, 0.1, i % 2 ? '#cd6446' : '#c84a52')
  }
}

// North kitchen passage and southern exit. A shallow rolled canopy curves
// across the two portals. Small vase and bird reliefs on the corbels follow
// the local newspaper's description, without claiming an exact carving.
function portals(b: Batch) {
  const { wood: grain, lattice } = finishes()
  for (const s of doors) {
    const end = s > 0 ? 5.463 : outer
    const mid = (end + 3.053) * s * 0.5
    const len = end - 3.053
    floor(b, mid, crossZ, len, 2 * crossHalf)
    if (s < 0) b.box(-10.386, 0.139, crossZ, 1.08, 0.098, crossHalf * 2, sand, 0, 0, 0.063)
    for (const k of doors) {
      const v = crossZ + k * (crossHalf + 0.031)
      b.box(mid, 0.39, v, len, 0.396, 0.149, '#91705a')
      b.box(mid, 0.627, v, len, 0.089, 0.166, sand)
      b.box(s * 3.117, 1.514, v, 0.226, 2.813, 0.156, grain)
      b.box(s * 3.139, 1.431, v + k * 0.411, 0.168, 2.458, 0.752, grain)
      b.panel(s * 3.043, 1.676, v + k * 0.413, 0.64, 1.413, lattice, (-s * Math.PI) / 2)
      for (const x of [3.181, end - 0.132]) {
        b.pole(s * x, 1.426, v, 0.136, 2.506, wood)
        b.pole(s * x, 0.321, v, 0.231, 0.313, '#958166')
        b.box(s * x, 1.628, v - k * 0.136, 0.212, 2.394, 0.073, walnut)
      }
    }
    b.box(s * 3.168, 2.665, crossZ, 0.314, 0.474, 3.395, wood)
    b.box(s * 3.169, 2.446, crossZ, 0.387, 0.087, 2.108, walnut)
    b.box(s * 3.077, 2.69, crossZ, 0.061, 0.161, 1.832, '#a5683a')
    for (let j = 0; j < 15; j++) {
      const dz = (j - 7) * 0.129
      const dh = 0.22 * Math.cos(dz * 1.63)
      b.box(
        mid,
        2.371 + dh,
        crossZ + dz,
        len + 0.047,
        0.084,
        0.138,
        j % 2 ? '#935634' : '#825236',
        0.343 * Math.sin(dz * 1.63),
      )
    }
    for (const x of s < 0 ? [5.315, 7.942, 10.564] : [5.29]) {
      b.box(x * s, 2.363, crossZ, 0.19, 0.154, 2 * crossHalf, wood)
      for (const k of doors) b.pole(s * x, 1.35, crossZ + 0.876 * k, 0.103, 2.351, wood)
      if (s < 0) b.box(x * s, 2.278, crossZ, 0.099, 0.038, 0.514, light)
    }
    b.ao(s * 3.791, crossZ, 2.88, 2.595, 0.21)
    for (const z of [2.758, 5.877]) {
      const x = 1.935 * s
      for (const k of doors) {
        const u = x + k * 0.359
        b.add(pot, u, 2.687, z, 0.278, 0.185, 0.131, plank)
        b.pole(u, 2.819, z, 0.106, 0.095, '#b37a46')
        b.box(u, 2.784, z, 0.196, 0.037, 0.134, '#c78b53')
        b.sphere(x + k * 0.182, 2.54, z + 0.14, 0.253, 0.124, 0.097, '#ab6539')
        b.sphere(x + k * 0.257, 2.617, z + 0.14, 0.099, 0.099, 0.088, '#ae7448')
        b.sphere(x + k * 0.278, 2.642, z + 0.184, 0.026, 0.026, 0.018, walnut)
        rail(b, [x + k * 0.218, 2.56, z + 0.171], [x + k * 0.071, 2.492, z + 0.182], 0.056, '#c1905e')
        rail(b, [x + k * 0.283, 2.615, z + 0.143], [x + k * 0.354, 2.6, z + 0.143], 0.027, '#b57b47')
      }
    }
  }
}
export function sideRooms(b: Batch) {
  for (const [x, z, w, d] of roomWalls) {
    const facade = x < -5.32
    b.box(
      x,
      1.517,
      z,
      w,
      3.025,
      d,
      facade ? courses() : plaster(),
      0,
      0,
      0,
      facade ? '#e6dfd3' : '#e2d7bf',
    )
  }
  b.box(0, 2.883, -11.178, 10.26, 0.209, 0.172, wood)
  b.box(0, 2.94, -7.115, 10.24, 0.244, 0.262, wood)
  b.box(8.02, 2.698, 5.271, 5.11, 0.086, 7.61, wood)
  b.box(0, 3.01, -9.216, 10.317, 0.091, 4.141, wood)
  portals(b)
  kitchen(b)
  rearRoom(b)
}
