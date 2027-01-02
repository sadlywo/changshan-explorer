import * as T from 'three'
import { type Batch } from '../world/batch'
import { sign, light, rng } from '../world/materials'
import { finishes } from './heritageMaterials'
import { decor } from './dechuanPaint'
import { rail, skin, surface, type P } from './landmarkShapes'
import { front, sill } from './dechuanFloor'

const sides = [-1, 1],
  ink = '#302e29',
  stone = '#747065',
  tile = '#393a39',
  bronze = '#a28450'
const cap = surface('dechuan-pan', 8, 1, (u, t) => [
  -Math.cos(Math.PI * u),
  Math.sin(Math.PI * u),
  t - 0.5,
])
const cableRing = new T.TorusGeometry(0.126, 0.009, 4, 17)
const bikeTyre = new T.TorusGeometry(0.227, 0.041, 6, 25)
const lampCap = new T.CylinderGeometry(0.039, 0.18, 0.105, 20)
const castFlower = new T.TorusGeometry(0.071, 0.012, 6, 8)
const redStone = '#ae806f'
const clay = new T.MeshStandardMaterial({ roughness: 0.88, side: T.DoubleSide })
function wall() {
  const layer = new T.BufferGeometry(),
    xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (const [x1, x2, y] of [
    [-13.3, -0.925, 0],
    [-0.925, 0.925, 3.14],
    [0.925, 13.3, 0],
  ]) {
    const index = xyz.length / 3
    for (const top of [y, 6.91])
      for (const x of [x1, x2]) {
        xyz.push(x, top, 0)
        uv.push(x / 26.6 + 0.5, top / 6.91)
      }
    indices.push(index, index + 1, index + 3, index + 3, index + 2, index)
  }
  layer.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  layer.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  layer.setIndex(indices)
  layer.computeVertexNormals()
  return layer
}
const frontLayer = wall()
function stamped(b: Batch, x: number, y: number, z: number, s: number) {
  b.add(castFlower, x, y, z, s, s, s, stone, 0, 0, Math.PI / 8)
  for (let j = 0; j < 8; j++) {
    const a = (Math.PI * j) / 4
    b.box(
      x + s * 0.042 * Math.cos(a),
      y + s * 0.042 * Math.sin(a),
      z + 0.006,
      0.073 * s,
      0.021 * s,
      0.021,
      '#999388',
      0,
      0,
      a,
    )
  }
  b.pole(x, y, z + 0.026, 0.049 * s, 0.044, '#aba592', Math.PI / 2)
}

function door(b: Batch) {
  const { stone: rock, wood, motto } = finishes()
  const { flowers } = decor()
  for (const [y, v, d, w] of [
    [0.217, 0.693, 0.414, 2.34],
    [0.289, 0.318, 0.342, 2.15],
    [sill, 0, 0.333, 2.069],
    [0.277, -0.351, 0.357, 1.79],
  ]) {
    b.box(0, y * 0.5, front + v, w, y, d, rock, 0, 0, 0, '#b8b3af')
  }
  for (const s of sides) {
    // Restrained red sandstone jambs and stepped corner blocks above the reveal.
    b.box(s * 1.067, 1.793, front - 0.096, 0.326, 3.155, 0.541, rock, 0, 0, 0, '#fcbaa9')
    b.box(s * 1.071, 0.289, front, 0.39, 0.123, 0.477, '#8a685f')
    b.box(s * 1.07, 0.382, front, 0.377, 0.076, 0.425, redStone)
    b.box(s * 1.04, 1.742, front + 0.18, 0.048, 2.68, 0.032, '#915f51')
    for (let k = 0; k < 3; k++) {
      const u = 0.875 - 0.037 * k
      b.box(s * u, 2.925 + 0.09 * k, front - 0.044, 0.077 * (k + 1), 0.094, 0.418, redStone)
      b.pole(s * (u - 0.039 * k), 2.925 + 0.09 * k, front - 0.044, 0.091, 0.391, '#997063', Math.PI / 2)
    }
    // Tall wooden doors fold inward to leave a clear passage.
    b.box(s * 0.943, 1.722, front - 0.945, 0.112, 2.829, 1.26, wood)
    for (let j = 0; j < 7; j++)
      b.box(
        s * 0.878,
        1.728,
        front - 0.424 - 0.173 * j,
        0.03,
        2.772,
        0.168,
        wood,
        0,
        0,
        0,
        j % 3 ? '#997363' : '#b88262',
      )
    for (let j = 0; j < 3; j++) {
      b.box(s * 0.845, 0.775 + 0.92 * j, front - 0.945, 0.068, 0.159, 1.249, ink)
      for (let k = 0; k < 4; k++)
        b.pole(
          s * 0.804,
          0.778 + 0.92 * j,
          front - 0.497 - k * 0.296,
          0.043,
          0.043,
          bronze,
          0,
          Math.PI / 2,
        )
    }
    b.add(cableRing, s * 0.762, 1.46, front - 1.211, 0.735, 0.735, 0.735, bronze, 0, Math.PI / 2)
  }
  b.box(0, 3.255, front - 0.04, 2.49, 0.291, 0.438, rock, 0, 0, 0, '#f0b19a')
  b.box(0, 3.119, front - 0.217, 1.764, 0.048, 0.428, '#89604e')
  b.panel(0, 3.27, front + 0.188, 0.826, 0.268, motto)
  b.box(0, 3.677, front + 0.081, 2.497, 0.522, 0.178, rock, 0, 0, 0, '#dad9d4')
  for (const [y, w, h, d, m] of [
    [3.44, 2.62, 0.084, 0.3, stone],
    [3.916, 2.76, 0.072, 0.282, stone],
    [4.055, 2.867, 0.212, 0.293, '#575448'],
    [4.216, 2.933, 0.095, 0.372, '#8d877a'],
    [4.376, 3.017, 0.225, 0.41, stone],
    [4.572, 3.106, 0.152, 0.491, '#655e53'],
    [4.735, 3.278, 0.18, 0.586, '#847f73'],
    [4.841, 3.447, 0.069, 0.695, '#524e43'],
  ] as const)
    b.box(0, y, front + d / 2 - 0.106, w, h, d, m)
  for (const [y, z, w] of [
    [4.055, 0.193, 2.84],
    [4.376, 0.31, 2.93],
  ])
    b.panel(0, y, front + z, w, 0.208, flowers)
  for (let j = -4; j < 5; j++) stamped(b, j * 0.336, 4.39, front + 0.327, 1.09)
  for (const s of sides)
    for (let j = 0; j < 5; j++) {
      b.box(
        s * (1.248 + j * 0.057),
        3.98 + 0.111 * j,
        front + 0.089,
        0.156,
        0.171,
        0.378,
        j % 2 ? '#7a756b' : '#8d887f',
      )
      b.pole(
        s * (1.289 + j * 0.061),
        3.914 + 0.111 * j,
        front + 0.205,
        0.078,
        0.21,
        '#6c685f',
        Math.PI / 2,
      )
    }
  // A shallow tiled hood with rising corners, sculpted drip noses and finials.
  const peak = (u: number) => 0.188 * u ** 6
  const hood = surface('dechuan-hood', 30, 3, (u, v) => [
    (u - 0.5) * 3.87,
    peak(u * 2 - 1) - 0.29 * v,
    0.978 * v,
  ])
  skin(b, hood, [0, 5.305, front], [1, 1, 1], '#4c4a45')
  for (let j = -10; j <= 10; j++) {
    const x = j * 0.185,
      y = 5.293 + peak(j / 10)
    b.box(x, y - 0.259, 16.457, 0.081, 0.118, 1.015, '#6b6256', 0.268)
    b.add(
      cap,
      x,
      y - 0.107,
      16.476,
      0.068,
      0.074,
      1.038,
      clay,
      0.278,
      0,
      0,
      new T.Color(j % 2 ? tile : '#514f48'),
    )
    b.pole(x, y - 0.241, 17.001, 0.125, 0.072, '#605e56', Math.PI / 2)
    stamped(b, x, y - 0.241, 17.047, 0.622)
    if (j < 10) {
      b.box(
        x + 0.091,
        y - 0.357,
        16.923,
        0.157,
        0.153,
        0.061,
        '#534f47',
        0.157,
        0,
        0.109 * (j / 10) ** 5,
      )
      b.pole(x + 0.091, y - 0.439, 16.924, 0.112, 0.046, stone, Math.PI / 2)
    }
  }
  for (const s of sides) {
    const x = s * 1.929
    rail(b, [x, 5.547, 16.05], [x, 5.259, 16.706], 0.135, stone, 0.165)
    rail(b, [x, 5.259, 16.706], [x + s * 0.087, 5.391, 17.067], 0.153, stone, 0.146)
    for (let i = 0; i < 4; i++)
      b.box(
        x + s * 0.087,
        5.437 + i * 0.085,
        17.071,
        0.206 - i * 0.044,
        0.088,
        0.186 - i * 0.024,
        stone,
        0,
        0,
        -s * 0.15,
      )
    b.box(x + s * 0.123, 5.77, 17.071, 0.061, 0.147, 0.081, '#8a8577', 0, 0, -s * 0.31)
  }
  // Discreet identification, distinct from the real horizontal red paper.
  b.box(1.708, 1.681, front + 0.047, 0.623, 0.393, 0.07, '#464539')
  b.panel(
    1.708,
    1.681,
    front + 0.089,
    0.589,
    0.363,
    sign('德川行', '#355b50', '#efe6c6', 1.69, 'bold', '天 马 街 道'),
  )
  b.ao(0, 16.51, 6.7, 2.4, 0.135)
}

function liveWires(b: Batch) {
  const r = rng(115)
  for (let k = 0; k < 6; k++) {
    const a = -12.81 + r(),
      c = 12.82 - r()
    const height = (x: number) =>
      3.58 +
      (k - 2.5) * 0.024 +
      0.052 * Math.sin(x * 0.7 + k * 0.56) -
      0.297 * Math.cos((x + 3) * 0.407)
    const d = 0.012 + (k % 3) * 0.007
    for (let j = 0; j < 15; j++) {
      const at = (t: number): P => {
        const x = a + ((c - a) * t) / 15
        return [x, height(x), 16.297 + 0.09 * Math.cos(x * 0.65 + k * 0.27)]
      }
      rail(b, at(j), at(j + 1), d, ['#262626', '#313432', '#737066'][k % 3])
    }
    for (let j = 0; j < 3; j++)
      b.add(
        cableRing,
        0.94 + 0.211 * j + r() * 0.081,
        3.492 + k * 0.029 + r() * 0.037,
        16.421 + k * 0.008,
        0.67 + r() * 0.43,
        0.44 + r() * 0.32,
        0.99,
        '#262523',
        0,
        -0.46 + r() * 0.78,
        r() * 0.42,
      )
  }
  for (const x of [-11, -7.8, -4.31, 1.639, 6.23, 9.3, 12.21]) {
    b.box(x, 3.57, 16.201, 0.053, 0.445, 0.437, '#56514a')
    b.pole(x, 3.764, 16.352, 0.11, 0.083, '#999280')
  }
  for (const x of [-6.43, 2.374, 10.91]) {
    b.box(x, 3.462, 16.086, 0.114, 0.45, 0.136, ink)
    rail(b, [x, 3.426, 16.11], [x, 3.678, 16.68], 0.044, ink)
    rail(b, [x, 3.678, 16.68], [x, 3.672, 16.91], 0.04, ink)
    b.pole(x, 3.576, 16.91, 0.041, 0.218, ink)
    b.add(lampCap, x, 3.464, 16.91, 1, 1, 1, '#597060')
    b.sphere(x, 3.349, 16.91, 0.132, 0.172, 0.132, light)
  }
  for (const [x, w] of [
    [-10.5, 1.78],
    [-7.17, 1.23],
    [-3.86, 2.32],
    [3.965, 1.564],
    [8.74, 1.57],
    [11.36, 1.29],
  ]) {
    const y = 1.864
    b.box(x, y, 16.021, w + 0.18, 1.631, 0.092, '#bcb2a0')
    b.box(x, y, 16.077, w, 1.47, 0.052, '#313a3b')
    for (const s of sides) {
      b.box(x + s * w * 0.241, y, 16.121, w * 0.476, 1.402, 0.047, s > 0 ? '#4b5b61' : '#334347')
      b.box(x + s * w * 0.473, y, 16.194, 0.028, 1.47, 0.029, '#9c968a')
    }
    b.box(x, y, 16.198, w, 0.045, 0.032, '#a69f92')
    for (let j = 1; j < 11; j++)
      b.box(x + w * (j / 11 - 0.5), y, 16.198, 0.017, 1.481, 0.023, '#85817a')
    b.box(x, 1.095, 16.136, w + 0.217, 0.088, 0.298, stone)
    if (x < 0 || x === 8.74) {
      b.box(x, 2.873, 16.392, w + 0.45, 0.041, 0.909, '#82734b', 0.246)
      for (let j = 0; j < 24; j++)
        b.box(x + ((j - 11.5) * (w + 0.45)) / 24, 2.901, 16.392, 0.012, 0.025, 0.912, '#bd9b5a', 0.246)
      for (const s of sides)
        rail(b, [x + s * w * 0.47, 2.46, 16.078], [x + s * w * 0.47, 2.733, 16.75], 0.047, ink)
    }
  }
  for (const x of [-8.77, 5.52, 9.973]) {
    const y = x < 0 ? 1.65 : x < 6 ? 1.73 : 2.42
    b.box(x, y, 16.211, 0.853, 0.629, 0.352, '#dad9ce')
    b.box(x, y, 16.411, 0.599, 0.546, 0.071, '#525c5c')
    b.pole(x, y, 16.467, 0.474, 0.055, '#39404a', Math.PI / 2)
    for (let j = -5; j <= 5; j++) b.box(x, y + j * 0.047, 16.507, 0.59, 0.013, 0.019, '#bbbcb1')
    b.box(x + 0.34, y + 0.173, 16.39, 0.143, 0.061, 0.031, '#2f6584')
    rail(b, [x - 0.476, y - 0.34, 16.095], [x - 0.538, 0.312, 16.13], 0.045, '#bbb7a0')
    for (const s of sides) b.box(x + s * 0.31, y - 0.344, 16.24, 0.05, 0.049, 0.44, '#777467')
  }
  // Recessed glazing, top lights and a faded metal lip under the left awning.
  b.box(-3.86, 2.182, 16.221, 2.33, 0.073, 0.061, '#a09073')
  b.box(-3.86, 2.576, 16.222, 2.354, 0.061, 0.078, '#5a513f')
  for (const u of [-4.448, -3.861, -3.272]) b.box(u, 1.843, 16.227, 0.046, 1.527, 0.061, '#b5ac99')
  for (let i = 0; i < 28; i++) {
    const x = -5.2 + i * 0.099
    b.box(
      x,
      2.751 + 0.01 * Math.sin(i),
      16.825,
      0.102,
      0.085 + 0.011 * Math.sin(i * 3),
      0.024,
      i % 5 ? '#a38549' : '#7f6535',
      0.178,
    )
  }
  for (const s of sides) {
    const v = s * 1.43
    rail(b, [v, 3.301, 16.089], [v * 1.09, 3.211, 16.256], 0.022, ink)
    b.add(cableRing, v, 3.108, 16.249, 0.795, 0.947, 0.998, '#514944')
  }
  // An old shade tied over one barred window and striped domestic curtains.
  for (let j = 0; j < 9; j++) {
    const x = 3.32 + j * 0.162
    const y = 1.826 + 0.013 * j
    b.box(
      x,
      y,
      16.225 + 0.026 * Math.cos(j * 2),
      0.187,
      1.338,
      0.024,
      j % 3 ? '#6b645a' : '#726d67',
      0,
      Math.sin(j) * 0.076,
      0.037,
    )
    b.box(
      -4.882 + j * 0.25,
      1.501,
      16.148,
      0.211,
      0.693 + 0.042 * Math.cos(j * 2),
      0.012,
      j % 2 ? '#45576c' : '#303d50',
    )
  }
  b.box(3.961, 2.555, 16.257, 1.721, 0.115, 0.059, '#3e6454')
  for (const x of [-5.3, 2.523, 6.87]) {
    b.box(x, 0.134, 17.207, 0.652, 0.019, 0.286, ink)
    for (let j = 0; j < 14; j++) b.box(x + (j - 6.5) * 0.045, 0.152, 17.209, 0.022, 0.026, 0.299, stone)
  }
}

function wheel(b: Batch, x: number, z: number) {
  b.add(bikeTyre, x, 0.412, z, 1, 1, 1, '#2a2928')
  b.pole(x, 0.412, z, 0.081, 0.102, stone, Math.PI * 0.5)
  for (let j = 0; j < 8; j++)
    b.box(x, 0.412, z, 0.418, 0.007, 0.008, '#8e8a82', 0, 0, (j * Math.PI) / 8)
}
function cargo(b: Batch) {
  const blue = '#417092',
    metal = '#a09f95',
    dark = '#343534'
  const u = 8.3,
    v = 17.17
  b.ao(u, v, 4, 1.65, 0.142)
  for (const s of sides) {
    wheel(b, u + 0.563, v + s * 0.489)
    b.box(u + 0.396, 0.856, v + s * 0.448, 1.568, 0.396, 0.045, blue)
    b.box(u + 0.396, 1.071, v + s * 0.451, 1.578, 0.032, 0.055, metal)
    for (let i = 0; i < 4; i++)
      b.box(u + i * 0.506 - 0.375, 0.868, v + s * 0.481, 0.045, 0.427, 0.042, metal)
  }
  b.box(u + 0.396, 0.636, v, 1.541, 0.067, 0.906, dark)
  b.box(u + 1.177, 0.856, v, 0.061, 0.388, 0.918, blue)
  b.box(u - 0.38, 0.856, v, 0.065, 0.393, 0.924, blue)
  for (let k = 0; k < 4; k++) {
    b.box(u + 0.21 + k * 0.205, 1.136, v, 0.186, 0.169, 0.71, k % 2 ? '#9e8662' : '#84724e')
    b.box(u + 0.21 + k * 0.205, 1.21, v, 0.043, 0.049, 0.712, '#44382c')
  }
  b.box(u - 0.58, 0.811, v, 0.41, 0.44, 0.437, blue)
  b.sphere(u - 0.63, 1.03, v, 0.492, 0.116, 0.452, ink)
  b.box(u - 0.832, 0.498, v, 1.061, 0.113, 0.414, blue)
  wheel(b, u - 1.31, v)
  rail(b, [u - 1.31, 0.412, v], [u - 1.138, 1.144, v], 0.068, metal)
  b.box(u - 1.14, 1.164, v, 0.073, 0.063, 0.672, ink)
  b.sphere(u - 1.32, 0.958, v, 0.141, 0.149, 0.228, '#d0ccba')
  b.box(u - 1.21, 0.958, v, 0.152, 0.16, 0.219, blue)
  const x = -2.47,
    z = 16.872
  b.ao(x, z, 2.625, 0.687, 0.144)
  for (const s of sides) wheel(b, x + s * 0.491, z)
  for (const [a, h, c, y] of [
    [-0.49, 0.41, -0.26, 0.947],
    [-0.49, 0.41, 0, 0.393],
    [0, 0.393, -0.26, 0.947],
    [0, 0.393, 0.458, 0.892],
    [0.457, 0.892, 0.489, 0.409],
  ])
    rail(b, [x + a, h, z], [x + c, y, z], 0.036, blue)
  b.box(x + 0.454, 1.086, z, 0.042, 0.348, 0.043, metal)
  b.box(x + 0.459, 1.238, z, 0.048, 0.041, 0.534, ink)
  b.sphere(x - 0.292, 0.994, z, 0.348, 0.088, 0.194, ink)
  b.box(x + 0.639, 0.882, z, 0.261, 0.201, 0.315, dark)
  for (let j = 0; j < 6; j++)
    b.box(x + 0.528 + 0.0447 * j, 0.881, z + 0.162, 0.012, 0.203, 0.016, '#9c9990')
  b.box(x + 0.638, 0.98, z, 0.281, 0.018, 0.333, metal)
}
export function streetGate(b: Batch, shell: Batch) {
  shell.add(frontLayer, 0, 0, front + 0.008, 1, 1, 1, decor().plaster)
  door(b)
  liveWires(b)
  cargo(b)
}
