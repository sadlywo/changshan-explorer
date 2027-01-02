import type { Batch } from '../world/batch'
import { light, sign } from '../world/materials'
import { stationMaterials } from './stationMaterials'
import type { LocalBox } from './landmarkShapes'

const navy = '#163552',
  white = '#fffaee',
  alloy = '#a7b3b8',
  steel = '#676f72',
  dark = '#293339',
  rubber = '#171f23',
  ochre = '#e1ae50',
  floor = 1.615

// Both the metal frames and the collision strips are cut around these openings.
// Keep the main passages aligned with the two sides of the middle planter.
export const wingEntrances = [29.288, 34.946]
const mainDoor = 10.177,
  wingDoor = 6.191,
  centralGap = 2.06,
  outerGap = 4.55,
  wingGap = 1.78
const rows = [-6.9, -3.204, 0.472, 3.253]
const aisles = [-19.439, -10.23, 10.23, 19.439]
const pillars = [-22.471, -10.836, 10.836, 22.471]
const panes: [number, number, number][] = [[0, mainDoor, centralGap * 2]]

export const hallBoxes: LocalBox[] = [
  // Everything behind the checked side of the station is closed.
  [0, -14.74, 52.4, 8.72, 12.2],
  [35.51, -9.78, 18.72, 18.52, 12.2],
  [-35.51, -9.88, 18.72, 18.32, 12.2],
  [29.415, 0.11, 3.8, 1.262, 3.6],
  [37.197, -0.159, 8.98, 0.8, 3.04],
  // West drinking-water unit and east baggage scanner.
  [-25.542, -2.46, 0.804, 2.3, 3.62],
  [24.53, 2.35, 1.062, 4.27, 3.3],
  [0, -10.05, 4.59, 0.872, 2.85],
  [-2.967, -9.574, 0.55, 0.45, 3.44],
]
const luggage: [number, number, string][] = [
  [-9.242, 4.223, '#954334'],
  [8.681, 1.433, '#406562'],
  [-8.083, -4.162, '#314d6f'],
]
for (const [x, z] of luggage) hallBoxes.push([x, z, 0.431, 0.302, 2.61])
for (const x of pillars) hallBoxes.push([x, -4.912, 0.73, 0.73, 12])
for (const x of aisles) for (const z of rows) hallBoxes.push([x, z, 6.23, 1.31, 2.71])
for (let i = -4; i <= 4; i++) hallBoxes.push([-32.152 + i * 1.053, 1.465, 0.192, 2.883, 2.64])
for (const s of [-1, 1]) {
  hallBoxes.push(
    [26.163 * s, -2.02, 0.458, 16.8, 12],
    [44.611 * s, 2.805, 0.436, 7.28, 12],
    [15.475 * s, 6.306, 22.22, 0.33, 12],
    [5.445 * s, 8.266, 0.27, 4.13, 6],
    [26.793 * s, 6.194, 0.535, 0.546, 6.5],
    [32.118 * s, 6.226, 0.974, 0.593, 6.5],
    [41.019 * s, 6.194, 7.565, 0.546, 6.5],
  )
  for (const u of [4.813, 11.915, 19.019, 26.12]) hallBoxes.push([u * s, 6.022, 0.918, 1.173, 12])
  panes.push([(s * (5.306 + outerGap)) / 2, mainDoor, 5.306 - outerGap])
  for (const u of wingEntrances)
    for (const side of [-1, 1])
      panes.push([s * u + (side * (2.312 + wingGap)) / 2, wingDoor, 2.312 - wingGap])
}
for (const [x, z, w] of panes) hallBoxes.push([x, z, w + 0.07, 0.242, 4.85])

export function openDoors(b: Batch) {
  const m = stationMaterials()
  const head = (x: number, z: number, width: number) => {
    b.box(x, 4.811, z, width, 0.118, 0.159, alloy)
    b.panel(x, 4.445, z, width, 0.647, m.glass)
    b.box(x, 4.114, z, width, 0.134, 0.213, steel)
    b.box(x, 4.086, z + 0.108, width, 0.039, 0.018, alloy)
    b.box(x, 1.619, z, width, 0.016, 0.177, steel)
    b.panel(
      x,
      4.444,
      z - 0.025,
      1.762,
      0.499,
      sign('站前广场', '#096149', white, 3.53, 'bold', 'Station Square'),
      Math.PI,
    )
  }
  head(0, mainDoor, 10.612)
  for (const s of [-1, 1]) for (const x of wingEntrances) head(s * x, wingDoor, 4.624)
  for (const [x, z, width] of panes) {
    b.panel(x, 2.821, z, width, 2.441, m.glass)
    b.box(x, 1.687, z, width, 0.131, 0.117, steel)
    if (!x) for (const u of [-1.02, 0, 1.02]) b.box(u, 3.231, z, 0.057, 3.206, 0.083, alloy)
    b.box(x, 2.854, z, width, 0.109, 0.141, '#e5e1d0')
    b.box(x, 2.772, z, width, 0.042, 0.142, navy)
    for (const s of [-1, 1]) {
      const u = x + (s * width) / 2
      b.box(u, 3.231, z, 0.081, 3.206, 0.131, steel)
      const k = u - s * 0.112
      b.pole(k, 2.858, z + 0.129, 0.037, 0.899, alloy)
      for (const h of [-1, 1]) b.box(k, 2.858 + h * 0.382, z + 0.091, 0.035, 0.046, 0.116, alloy)
    }
  }
}

// 16 linked banks, with ten seats on each side of a common backrest.
// The two wide longitudinal aisles carry passengers around the columns.
export function seating(b: Batch) {
  for (const x of aisles)
    for (const z of rows) {
      b.ao(x, z, 7.97, 2.28, floor + 0.008)
      for (const d of [-1, 1]) {
        b.box(x, 1.99, z + d * 0.288, 6.16, 0.119, 0.135, steel)
        for (const t of [-1, 1]) {
          b.box(x + d * 2.186, 1.808, z + t * 0.286, 0.114, 0.373, 0.089, steel, -t * 0.39)
          b.box(x + d * 2.186, 1.645, z + t * 0.377, 0.156, 0.045, 0.184, rubber)
        }
      }
      for (let i = 0; i < 10; i++) {
        const u = x + (i - 4.5) * 0.617
        for (const side of [-1, 1]) {
          const v = z + side * 0.36
          b.box(u, 2.067, v, 0.569, 0.086, 0.536, '#4c7185', -side * 0.061)
          b.box(u, 2.376, z + side * 0.092, 0.569, 0.581, 0.085, '#587e91', -side * 0.147)
          b.box(u, 2.668, z + side * 0.047, 0.571, 0.026, 0.091, alloy)
        }
        if (i % 2 === 1) {
          b.box(u + 0.308, 2.15, z, 0.05, 0.32, 0.084, alloy)
          b.box(u + 0.308, 2.29, z, 0.052, 0.051, 1.039, alloy)
        }
      }
    }
}

export function interior(b: Batch) {
  const m = stationMaterials()
  for (const s of [-1, 1]) {
    // The station side of the gate is separated by glazed balustrades,
    // with a continuous handrail where the platform is out of bounds.
    b.box(s * 14.165, 2.849, -10.434, 23.844, 0.072, 0.091, alloy)
    b.box(s * 14.165, 1.689, -10.434, 23.844, 0.103, 0.099, steel)
    for (let i = 0; i < 15; i++) {
      const x = s * (2.296 + i * 1.585)
      b.box(x, 2.251, -10.438, 0.076, 1.245, 0.083, steel)
      b.panel(x + s * 0.792, 2.251, -10.434, 1.58, 1.089, m.glass)
    }
    b.box(s * 14.68, 1.622, -9.936, 22.43, 0.009, 0.072, ochre)
    b.box(s * 14.68, 1.622, 5.419, 22.43, 0.009, 0.122, steel)
    b.box(s * 6.5, 1.622, -2.31, 0.126, 0.009, 15.51, steel)
    // tactile guidance from the approach through the glass vestibule
    for (const [y, z, d] of [
      [1.615, 8, 3.56],
      [1.625, 2.73, 6.95],
    ]) {
      const x = 3.681 * s
      b.ground(x, y, z, 0.394, d, '#c4a572')
      for (const k of [-1, 0, 1]) b.ground(x + 0.119 * k, y + 0.005, z, 0.041, d, '#e7c183')
    }
    for (let i = 0; i < 9; i++)
      b.ground(s * 3.681, 0.137 + (9 - i) * 0.163, 10.035 + i * 0.449, 0.411, 0.342, '#d3ae76')
    b.box(s * 3.681, 1.626, -0.934, 0.404, 0.011, 0.399, ochre)
    b.box(s * 2.572, 1.624, -7.338, 0.065, 0.012, 4.513, ochre)
    for (const x of [10.836, 22.471]) {
      b.box(s * x, 1.851, -4.912, 0.746, 0.465, 0.746, steel)
      b.box(s * x, 2.093, -4.912, 0.754, 0.042, 0.754, alloy)
    }
    b.box(s * 35.473, 6.615, 2.773, 18, 0.118, 7.13, '#d2cbb7')
    for (let i = 0; i < 6; i++) {
      const u = s * (27.845 + i * 2.981)
      b.box(u, 6.534, 2.792, 0.039, 0.045, 7.021, steel)
      for (const z of [1.16, 4.31]) b.box(u + s * 1.288, 6.523, z, 1.68, 0.064, 0.225, light)
    }
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 1.386
    b.box(x, 1.626, -8.416, 0.873, 0.013, 0.078, ochre)
    b.box(x, 1.626, -7.759, 0.073, 0.014, 0.522, ochre)
    for (const s of [-1, 1])
      b.box(x + s * 0.096, 1.626, -7.97, 0.077, 0.013, 0.318, ochre, 0, -s * 0.786)
  }
  sideServices(b)
  for (const [x, z, color] of luggage) {
    b.ao(x, z, 0.921, 0.647, 1.623)
    b.box(x, 2.012, z, 0.428, 0.612, 0.276, color)
    b.box(x, 2.012, z, 0.435, 0.621, 0.031, steel)
    for (const d of [-1, 1]) {
      const u = x + d * 0.152
      b.pole(u, 1.668, z, 0.097, 0.042, rubber, 0, Math.PI / 2)
      b.box(x + d * 0.099, 2.485, z - 0.097, 0.021, 0.392, 0.023, alloy)
      for (let i = -2; i <= 2; i++)
        b.box(x + i * 0.075, 2.014, z + d * 0.138, 0.032, 0.508, 0.027, color)
    }
    b.box(x, 2.692, z - 0.097, 0.24, 0.039, 0.042, rubber)
    b.box(x + 0.069, 2.217, z + 0.161, 0.132, 0.073, 0.007, white, 0, 0, 0.223)
  }
}

function sideServices(b: Batch) {
  const wall = (x: number, z: number, heading: string, sub: string) => {
    const dir = -Math.sign(x)
    b.box(x, 4.351, z, 0.164, 0.782, 3.24, dark)
    b.panel(
      x + dir * 0.092,
      4.351,
      z,
      3.17,
      0.72,
      sign(heading, navy, white, 4.4, 'bold', sub),
      (dir * Math.PI) / 2,
    )
  }
  wall(-25.88, -2.46, '饮水处', 'Drinking Water')
  wall(25.88, 2.35, '安 检', 'Security Check')
  b.box(-25.547, 2.518, -2.46, 0.75, 1.789, 2.281, alloy)
  b.box(-25.167, 2.732, -2.46, 0.039, 0.728, 2.107, dark)
  b.box(-25.164, 3.218, -2.46, 0.045, 0.212, 2.107, navy)
  for (let i = -1; i <= 1; i++) {
    const z = -2.46 + i * 0.666
    b.box(-25.089, 2.987, z, 0.185, 0.101, 0.091, alloy)
    b.pole(-25.015, 2.974, z, 0.067, 0.15, steel)
    b.box(-25.136, 3.221, z, 0.03, 0.067, 0.123, i > 0 ? '#80bdd1' : '#eb715f')
  }
  b.box(-25.109, 2.321, -2.46, 0.233, 0.087, 2.21, steel)
  for (let i = -20; i <= 20; i++) b.box(-25.064, 2.366, -2.46 + i * 0.05, 0.109, 0.007, 0.021, rubber)
  b.box(24.53, 2.545, 2.35, 1.046, 1.745, 1.691, '#356898')
  for (const s of [-1, 1]) {
    const z = 2.35 + 0.864 * s
    b.box(24.53, 2.82, z, 0.846, 0.731, 0.067, rubber)
    for (let i = -4; i <= 4; i++)
      b.box(24.53 + i * 0.093, 2.821, z + s * 0.036, 0.082, 0.703, 0.026, dark)
    b.box(24.53, 2.298, z + 0.605 * s, 1.048, 0.11, 1.256, alloy)
    for (const d of [-1, 1]) b.box(24.53 + d * 0.467, 1.951, z + s * 1.125, 0.084, 0.68, 0.084, steel)
    for (let j = 0; j < 10; j++)
      b.pole(24.53, 2.351, z + s * (0.098 + j * 0.118), 0.096, 0.953, steel, 0, Math.PI / 2)
    b.box(24.925, 3.475, 2.35 + s * 0.538, 0.11, 0.154, 0.118, s > 0 ? '#59b88e' : '#df7056')
  }
}
