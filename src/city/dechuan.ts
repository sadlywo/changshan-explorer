import * as T from 'three'
import { Batch } from '../world/batch'
import { light, sign, rng } from '../world/materials'
import { type Landmark, type LocalBox, rail, lantern, skin, surface } from './landmarkShapes'
import { merchantRooms, lodgingBoxes } from './dechuanRooms'
import { streetGate } from './dechuanGate'
import { decor } from './dechuanPaint'
import { yard } from './dechuanFloor'
import { finishes } from './heritageMaterials'

const sides = [-1, 1]
const offWhite = '#c4bbaa',
  fir = '#533121',
  umber = '#71452d',
  ink = '#2e241d',
  clay = '#383a38',
  slate = '#655f54'
const canopy = surface('dechuan-edge', 6, 1, (u, v) => [
  -Math.cos(Math.PI * u),
  Math.sin(Math.PI * u),
  v - 0.5,
])

// Rippled grey tile roofs. One repeated texture records pan courses and overlap,
// actual timber fascia, water drips and ridge ends complete the silhouette.
function eaves(
  b: Batch,
  detail: Batch,
  z: number,
  half: number,
  y: number,
  rise: number,
  width: number,
) {
  const m = decor(),
    pitch = Math.atan2(rise, half),
    slope = Math.hypot(rise, half)
  for (const s of sides) {
    const key = 'dc-pans-' + z + '-' + s
    const top = surface(key, 1, 1, (u, t) => [(u - 0.5) * width, rise * (1 - t), s * half * t])
    const uv = top.getAttribute('uv')
    for (let i = 0; i < 4; i++)
      uv.setXY(i, ((i % 2) * width) / 1.437, 1 - (Math.floor(i / 2) * slope) / 0.8)
    b.add(top, 0, y, z, 1, 1, 1, m.tiled)
    b.box(0, y + rise * 0.5 - 0.123, z + s * half * 0.5, width, 0.214, slope, clay, s * pitch)
    b.box(0, y - 0.169, z + s * (half - 0.095), width, 0.18, 0.144, ink)
    for (let j = -65; j <= 65; j++) {
      const x = (j * (width - 0.078)) / 131
      detail.box(
        x,
        y - 0.119,
        z + s * (half - 0.068),
        0.095,
        0.121,
        0.26,
        j % 3 ? '#785239' : '#4d3d2b',
        s * pitch,
      )
      skin(
        detail,
        canopy,
        [x, y + 0.048, z + s * (half - 0.091)],
        [0.063, 0.078, 0.252],
        j % 4 ? '#454444' : '#504a40',
      )
    }
    for (const u of sides) {
      const x = u * (width / 2 - 0.191)
      rail(b, [x, y + 0.048, z + s * half], [x, y + rise + 0.141, z], 0.29, slate, 0.2)
      rail(b, [x, y + 0.182, z + s * half], [x, y + rise + 0.284, z], 0.351, clay, 0.069)
    }
  }
  b.box(0, y + rise + 0.098, z, width + 0.077, 0.207, 0.287, '#70695b')
  b.box(0, y + rise + 0.211, z, width + 0.132, 0.054, 0.371, clay)
  for (const s of sides)
    for (let k = 0; k < 4; k++) {
      b.box(
        s * (width * 0.5 - 0.268 + k * 0.079),
        y + rise + 0.318 + 0.076 * k,
        z,
        0.462 - 0.088 * k,
        0.087,
        0.266 - 0.026 * k,
        '#5b584e',
      )
    }
}

function shell(b: Batch, detail: Batch) {
  const { plaster, floor } = decor()
  b.box(0, 0.06, 0, 29.71, 0.12, 35.93, '#878279')
  b.ground(0, 0.126, 16.943, 29.72, 2.02, floor, 6.7)
  b.box(0, yard * 0.5, -0.34, 26.556, yard, 32.523, '#83796c')
  b.ground(0, yard + 0.002, -0.34, 26.56, 32.5, floor, 6.117)
  for (const s of sides) {
    b.box(s * 7.125, 3.445, 15.76, 12.35, 6.89, 0.48, offWhite)
    b.box(s * 8.322, 3.377, 12.85, 9.77, 6.719, 5.71, '#634734')
    // Low eaves and high raised end walls create an irregular skyline.
    b.box(s * 13.127, 3.468, -0.309, 0.346, 6.936, 32.565, offWhite)
    b.panel(s * 13.305, 3.448, -0.309, 32.565, 6.895, plaster, (s * Math.PI) / 2)
    b.box(s * 13.135, 6.944, -0.309, 0.527, 0.111, 32.65, clay)
    b.box(s * 10.323, 3.222, 0.224, 5.78, 6.444, 19.666, offWhite)
    for (const j of sides) {
      const pitch = 0.348
      b.box(s * 9.927 + j * 1.985, 6.683, 0.07, 4.37, 0.164, 19.66, clay, 0, 0, -j * pitch)
      for (let k = 0; k < 23; k++)
        b.box(
          s * 9.927 + j * 1.986,
          6.788,
          -9.583 + 0.873 * k,
          4.36,
          0.092,
          0.087,
          '#55564f',
          0,
          0,
          -j * pitch,
        )
    }
    b.box(s * 9.93, 7.547, 0.071, 0.192, 0.197, 19.689, '#615e52')
    for (const [z, d, h] of [
      [12.872, 6.33, 7.027],
      [0.142, 6.606, 7.476],
      [-12.844, 7.635, 7.085],
    ]) {
      for (let k = 0; k < 3; k++) {
        const span = d - 1.67 * k
        b.box(s * 13.129, h + 0.766 * k, z, 0.289, 0.97, span, offWhite)
        b.box(s * 13.129, h + 0.409 + 0.766 * k, z, 0.36, 0.18, span + 0.16, '#756e62')
        b.box(s * 13.129, h + 0.575 + 0.766 * k, z, 0.469, 0.155, span + 0.376, clay)
        for (const j of sides)
          b.box(
            s * 13.129,
            h + 0.682 + 0.766 * k,
            z + j * (span / 2 + 0.089),
            0.441,
            0.115,
            0.351,
            '#534c41',
          )
      }
    }
  }
  b.box(0, 4.997, 15.795, 1.911, 3.803, 0.41, offWhite)
  b.box(0, 3.474, -16.396, 26.593, 6.947, 0.376, offWhite)
  b.panel(0, 3.466, -16.593, 26.59, 6.931, plaster, Math.PI)
  // Three transverse halls with timber lofts under the roofs.
  for (const [z, d, y, h] of [
    [12.89, 6.552, 6.656, 1.327],
    [0.16, 7.263, 6.923, 1.51],
    [-12.802, 7.562, 6.63, 1.579],
  ]) {
    b.box(0, y - 0.28, z, 26.16, 0.568, d - 0.16, fir)
    b.box(0, 5.138, z, 25.907, 2.931, d - 0.6, umber)
    eaves(b, detail, z, d * 0.5 + 0.469, y, h, 26.816)
  }
  b.box(0, 6.85, 15.961, 26.62, 0.088, 0.186, slate)
  b.box(1.608, 7.342, 15.916, 0.286, 1.187, 0.452, offWhite)
  for (const [height, size] of [
    [7.805, 0.294],
    [7.905, 0.357],
    [7.979, 0.426],
  ]) {
    b.box(1.608, height, 15.987, size, 0.102, 0.633, slate)
  }
  b.box(1.608, 8.071, 16.006, 0.423, 0.088, 0.758, clay, 0.187)
  b.pole(1.608, 8.089, 16.263, 0.146, 0.342, clay, Math.PI / 2)
  // Small step in the east parapet and exposed row of old roof tiles.
  b.box(-4.283, 6.936, 15.968, 11.39, 0.315, 0.191, offWhite)
  b.box(-4.283, 7.126, 16.013, 11.55, 0.09, 0.366, ink)
  for (let k = 0; k < 57; k++)
    skin(
      b,
      canopy,
      [-9.92 + k * 0.201, 7.193, 16.031],
      [0.073, 0.082, 0.405],
      k % 3 ? '#6a5549' : '#805339',
    )
}

const shafts = [10, 6.681, 3.415, -3.12, -6.24, -9.38]
function pillar(b: Batch, x: number, z: number, h: number) {
  b.ao(x, z, 0.987, 1.022, 0.211)
  b.box(x, 0.281, z, 0.403, 0.171, 0.403, '#655f56')
  b.pole(x, 0.432, z, 0.349, 0.183, '#9b9483')
  b.pole(x, 0.523, z, 0.377, 0.055, slate)
  b.pole(x, (h + 0.545) / 2, z, 0.252, h - 0.545, finishes().wood)
  b.pole(x, 0.636, z, 0.272, 0.143, ink)
  for (const y of [2.935, 5.855]) {
    if (y >= h - 0.125) continue
    b.box(x, y, z, 0.343, 0.176, 0.339, fir)
    b.box(x, y + 0.094, z, 0.384, 0.061, 0.4, umber)
    for (const s of sides) rail(b, [x, y - 0.083, z], [x + 0.485 * s, y + 0.323, z], 0.1, fir, 0.146)
  }
}

function panelRun(b: Batch, x: number, z: number, angle: number, n: number, w: number, top: boolean) {
  const sin = Math.sin(angle),
    cos = Math.cos(angle),
    size = w / n
  const y = top ? 5.067 : 1.731,
    h = top ? 2.483 : 2.963
  b.box(x, y, z, w, h, 0.162, fir, 0, angle)
  for (let j = 0; j < n; j++) {
    const off = (j + 0.5 - n / 2) * size
    b.panel(
      x + off * cos + sin * 0.087,
      y,
      z - off * sin + cos * 0.087,
      size - 0.032,
      h - 0.091,
      decor().doors,
      angle,
      0,
      ['#e0c7ac', '#ece3dc', '#e8d9cd', '#b6a698', '#fffdef'][Math.abs(Math.round(x + z * 2) + j) % 5],
    )
  }
  for (const s of sides)
    b.box(x + 0.063 * sin, y + s * h * 0.5, z + 0.063 * cos, w + 0.128, 0.119, 0.195, ink, 0, angle)
}
function portals(b: Batch) {
  const { wood } = finishes()
  for (const s of sides) {
    b.box(s * 3.417, 1.869, 12.835, 0.227, 3.355, 5.669, wood)
    panelRun(b, s * 3.286, 12.814, (-s * Math.PI) / 2, 6, 5.217, false)
    for (const z of [11.03, 14.47]) pillar(b, s * 3.116, z, 3.513)
    for (const z of shafts) pillar(b, s * 5.334, z, 6.067)
    for (const [z, d] of [
      [6.698, 6.486],
      [-6.222, 6.05],
    ]) {
      for (const top of [true, false]) panelRun(b, s * 7.352, z, (-s * Math.PI) / 2, 8, d, top)
      b.box(s * 6.38, 3.482, z, 2.286, 0.163, d + 0.231, umber)
      b.box(s * 5.312, 3.359, z, 0.297, 0.309, d + 0.411, wood)
      b.box(s * 5.303, 5.966, z, 0.381, 0.236, d + 0.477, umber)
      for (let j = 0; j < 21; j++)
        b.box(s * 5.324, 4.027, z - d * 0.5 + (j * d) / 20, 0.074, 0.912, 0.073, umber)
      for (const y of [3.722, 4.424]) b.box(s * 5.324, y, z, 0.122, 0.094, d + 0.188, wood)
      for (const j of sides) lantern(b, s * 5.27, 2.608, z + j * 1.532, 0.404, '#da682d')
    }
  }
  for (const [z, s] of [
    [10, -1],
    [3.491, 1],
    [-3.183, -1],
    [-9.38, 1],
  ]) {
    const width = 14.92
    b.box(0, 3.424, z, width, 0.324, 0.39, wood)
    b.box(0, 3.622, z, width, 0.082, 0.519, umber)
    b.box(0, 6.131, z, width, 0.217, 0.531, fir)
    b.box(0, 6.344, z, width, 0.237, 0.832, wood)
    panelRun(b, 0, z + 0.041 * s, s > 0 ? 0 : Math.PI, 18, width, true)
    for (const j of sides) {
      pillar(b, j * 2.136, z, 6.134)
      // Outer gallery posts and reveals segment the windows into paired bays.
      for (let k = 1; k <= 4; k++) {
        const x = j * (1.636 * k)
        b.box(x, 5.04, z + s * 0.174, 0.112, 2.606, 0.156, wood)
        b.box(x, 3.925, z + s * 0.222, 0.153, 0.142, 0.147, ink)
        b.box(x, 5.981, z + s * 0.221, 0.153, 0.103, 0.147, umber)
      }
      panelRun(b, j * 4.857, z + 0.065 * s, s > 0 ? 0 : Math.PI, 6, 5.211, false)
      for (let k = 0; k < 8; k++) {
        const u = j * (1.833 + k * 0.347)
        b.box(u, 3.218, z + 0.066 * s, 0.163, 0.136, 0.542, umber)
        b.box(u, 3.121, z + 0.077 * s, 0.116, 0.055, 0.405, fir)
      }
    }
    for (let k = 0; k < 18; k++)
      b.box((k - 8.5) * 0.837, 6.265, z + 0.344 * s, 0.077, 0.105, 0.926, umber)
  }
  // Deep entrance corridor and central loft, lit from the open wells.
  for (const [z, d] of [
    [12.881, 5.802],
    [0.142, 6.636],
    [-12.843, 7.136],
  ]) {
    b.box(0, 3.572, z, 23.018, 0.199, d, '#452f22')
    for (let k = -7; k <= 7; k++) b.box(k * 0.407, 3.422, z, 0.095, 0.166, d, umber)
    for (const k of [-1, 0, 1]) b.box(0, 3.277, z + k * 2.027, 6.844, 0.169, 0.205, fir)
    b.ao(0, z, 18.339, d * 1.32, 0.211)
    for (const j of sides)
      lantern(b, j * 1.646, 2.706, z + (Math.abs(z) < 1 ? 1.46 : 0.113), 0.446, '#df7638')
  }
  for (const s of sides) {
    // Solid storage bays continue around the counter. Back the cut-off side rooms
    // as well so looking along the hall cannot reveal the exterior through a gap.
    b.box(s * 7.533, 1.82, -10.858, 10.558, 3.33, 2.79, wood)
    panelRun(b, s * 2.235, -10.857, (-s * Math.PI) / 2, 3, 2.76, false)
    for (const side of sides)
      panelRun(b, s * 2.305, 0.154 + side * 2.081, (-s * Math.PI) / 2, 3, 2.27, false)
    for (const z of [6.613, -6.216]) {
      b.box(s * 4.365, 0.207, z, 0.176, 0.025, 5.712, '#453d33')
      b.box(0, 0.207, z + 2.826 * s, 8.71, 0.024, 0.145, '#554c40')
      for (let j = 0; j < 32; j++)
        b.box(s * 4.365, 0.225, z - 2.709 + 0.174 * j, 0.208, 0.019, 0.039, '#928874')
    }
  }
}

const boxes: LocalBox[] = [
  ...lodgingBoxes,
  [0, -14.315, 26.62, 4.639, 6.898],
  [0, -10.962, 4.018, 1.123, 1.28],
  ...[-8.77, 5.52, 9.973].map((x): LocalBox => [x, 16.323, 0.883, 0.39, 2.061]),
  [8.218, 17.16, 2.981, 1.09, 1.28],
  [-2.47, 16.881, 1.551, 0.442, 1.25],
  [-5.416, 8.405, 2.516, 1.386, 1.36],
  [4.487, 4.908, 1.991, 1.87, 1.82],
  [-4.457, -5.304, 1.796, 1.729, 1.41],
  [4.225, -7.833, 2.254, 1.709, 1.39],
]
for (const s of sides) {
  boxes.push(
    [s * 7.106, 15.813, 12.432, 0.543, 6.931],
    [s * 8.266, 12.775, 10.182, 5.65, 6.772],
    [s * 10.359, 0.303, 6.036, 19.79, 6.737],
    [s * 7.735, -10.746, 11.174, 2.813, 5.863],
    [s * 4.818, 10.191, 5.316, 0.522, 6.455],
    [s * 3.112, 11.03, 0.41, 0.41, 3.57],
    [s * 3.112, 14.47, 0.41, 0.41, 3.57],
    [s * 0.927, 15.024, 0.174, 1.39, 3.17],
  )
  for (const z of shafts) boxes.push([s * 5.334, z, 0.401, 0.401, 6.11])
  for (const z of [10, 3.491, -3.183, -9.38]) boxes.push([s * 2.134, z, 0.413, 0.421, 6.122])
}

function stock(b: Batch, x: number, z: number, k: number) {
  const r = rng(2431 + k)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < (i === 1 ? 3 : 2); j++) {
      const u = x + (i - 1) * 0.547,
        v = z + (r() - 0.5) * 0.187,
        y = 0.388 + j * 0.387
      b.box(u, y, v, 0.521, 0.371, 0.715, ['#b68c59', '#8c623f', '#c3a471'][(j + i + k) % 3])
      for (const s of sides) {
        b.box(u + s * 0.136, y, v, 0.026, 0.389, 0.725, '#735537')
        b.box(u, y, v + s * 0.243, 0.529, 0.382, 0.03, '#d0ab75')
      }
      if (i === 1 && j === 1)
        b.panel(u, y, v + 0.361, 0.23, 0.214, sign(k % 2 ? '茶' : '货', '#e0c99a', '#492c1b', 1))
    }
  for (const s of sides) b.box(x + s * 0.484, 0.259, z + 0.494, 0.114, 0.128, 0.924, umber)
}
function merchant(b: Batch) {
  const wood = finishes().wood
  // Brass steelyard suspended from a dark beam, two triangular leather slings.
  b.pole(-1.468, 1.867, -11.188, 0.065, 1.245, wood)
  b.box(-1.481, 2.418, -10.986, 0.075, 0.076, 0.463, wood)
  b.pole(-1.468, 2.293, -10.792, 0.026, 0.242, '#bb9360')
  rail(b, [-1.977, 2.172, -10.792], [-0.98, 2.212, -10.792], 0.034, '#b48b52')
  for (const s of sides) {
    const u = -1.468 + s * 0.396,
      y = 2.196 + s * 0.016
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3
      rail(
        b,
        [u, y, -10.792],
        [u + Math.cos(a) * 0.149, y - 0.441, -10.792 + Math.sin(a) * 0.149],
        0.009,
        '#d3a55c',
      )
    }
    b.pole(u, y - 0.444, -10.792, 0.322, 0.034, '#c69a52')
    b.pole(u, y - 0.469, -10.792, 0.272, 0.033, '#855d2e')
  }
  stock(b, -5.41, 8.471, 0)
  stock(b, 4.481, 4.909, 1)
  stock(b, -4.461, -5.319, 2)
  stock(b, 4.226, -7.847, 3)
  b.box(0, 1.76, -12.751, 16.314, 3.206, 1.24, '#3f2a1c')
  panelRun(b, 0, -12.043, 0, 8, 8.191, false)
  for (const z of [3.898, -8.987]) {
    const plaque =
      z > 0
        ? sign('德 川 行', '#342015', '#fad68d', 3.41, 'bold')
        : sign('货 栈', '#273e32', '#e0c28a', 3.41, 'bold')
    b.box(0, 3.421, z, 3.24, 0.99, 0.227, '#321f14')
    b.panel(0, 3.421, z + 0.12, 3.107, 0.858, plaque)
    for (const s of sides) {
      b.box(0, 3.421 + s * 0.464, z + 0.124, 3.322, 0.026, 0.021, '#ab844e')
      b.box(s * 1.594, 3.421, z + 0.121, 0.029, 0.969, 0.026, '#c49755')
      lantern(b, s * 1.747, 2.551, z, 0.532, '#c85623')
    }
  }
  const z = -10.941
  b.box(0, 0.719, z, 3.917, 1.015, 1.026, wood)
  b.box(0, 1.268, z, 4.017, 0.116, 1.117, umber)
  for (let j = -3; j <= 3; j++) {
    b.box(j * 0.536, 0.753, z + 0.536, 0.468, 0.767, 0.093, umber)
    b.box(j * 0.536, 0.766, z + 0.603, 0.401, 0.681, 0.035, '#412712')
    b.box(j * 0.536, 0.766, z + 0.624, 0.345, 0.604, 0.027, wood)
  }
  // Ledger, abacus, ink brush, stacked chests and glowing oil lamp.
  for (let i = 0; i < 5; i++) {
    b.box(0.817, 1.343 + i * 0.056, z, 0.49, 0.051, 0.339, '#d6bf96')
    b.box(0.817, 1.368 + i * 0.056, z, 0.511, 0.009, 0.347, '#37413e')
  }
  b.box(-0.174, 1.346, z + 0.066, 0.623, 0.033, 0.384, ink)
  for (let j = 0; j < 13; j++) {
    b.box(-0.451 + 0.046 * j, 1.373, z + 0.066, 0.012, 0.014, 0.356, '#bd9059')
    for (let i = 0; i < 6; i++)
      b.box(-0.451 + 0.046 * j, 1.391, z + 0.207 - i * 0.049, 0.037, 0.03, 0.031, '#ba7841')
  }
  b.pole(-0.903, 1.399, z, 0.107, 0.143, ink)
  for (let i = 0; i < 4; i++)
    b.pole(-0.932 + 0.022 * i, 1.537, z, 0.014, 0.236, umber, 0.073 * i, 0.19 - i * 0.11)
  b.pole(1.617, 1.427, z, 0.169, 0.206, '#352514')
  b.sphere(1.617, 1.598, z, 0.119, 0.219, 0.119, light)
  b.pole(1.617, 1.707, z, 0.154, 0.025, ink)
}
export const dechuan: Landmark = {
  w: 30,
  d: 36,
  h: 9.87,
  boxes,
  build(b) {
    const lod = new T.LOD(),
      close = new T.Group(),
      fine = new Batch(close)
    shell(b, fine)
    streetGate(fine, b)
    portals(fine)
    merchant(fine)
    merchantRooms(fine)
    fine.finish()
    const far = new T.Group(),
      low = new Batch(far)
    low.box(0, 1.66, 15.922, 1.92, 3.33, 0.184, ink)
    low.box(0, 4.579, 16.21, 3.28, 0.743, 0.53, slate)
    low.box(0, 5.036, 16.431, 3.84, 0.156, 0.986, clay, 0.29)
    low.finish()
    lod.addLevel(close, 0).addLevel(far, 130, 0.11)
    lod.applyMatrix4(b.parent)
    b.group.add(lod)
  },
}
