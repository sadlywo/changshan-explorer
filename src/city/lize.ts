import * as T from 'three'
import type { Batch } from '../world/batch'
import { light, tile, wall, sign } from '../world/materials'
import { surface, rail, type Landmark, type LocalBox, type P } from './landmarkShapes'
import { plaster, westPlaster, slate, oak, lizeBoard } from './lizeMaterials'

const timber = '#4b2c20',
  red = '#885432',
  grey = '#6b675e',
  black = '#282321',
  ash = '#3a3d3c',
  brass = '#b58a4e'
const pi = Math.PI
const dedication = lizeBoard('里择祠'),
  tablet = lizeBoard('尊祖修祠碑', 5)
const post = new T.CylinderGeometry(0.242, 0.257, 1, 8, 1, false, pi / 8)
const annulus = new T.TorusGeometry(0.082, 0.013, 6, 16)
const boxes: LocalBox[] = [
  [0, -13.89, 17.6, 6.08, 7.4],
  [-4.089, 3.9, 1.617, 0.737, 2.75],
]
const front = [-8.22, -5.06, -1.975, 1.975, 5.06, 8.22],
  main = [-5.98, -2.25, 2.25, 5.98]
for (const s of [-1, 1]) {
  boxes.push([s * 4.095, -4.515, 3.4, 0.51, 3.46])
  boxes.push(
    [8.603 * s, 0, 0.38, 33.86, 6.7],
    [5.364 * s, 14.576, 6.861, 4.7, 6.15],
    [s * 1.724, 15.97, 0.501, 2.91, 3.4],
    [s * 7.232, -0.356, 2.35, 8.18, 5.4],
  )
  for (const z of [8.67, 5.69, -5.5, -8.74]) boxes.push([s * 6.57, z, 0.41, 0.41, 3.1])
}
for (const x of main) for (const z of [-4.526, 2.45, 4.034]) boxes.push([x, z, 0.49, 0.49, 4.36])

function roof(
  b: Batch,
  width: number,
  z: number,
  base: number,
  rise: number,
  run: number,
  purlins: number,
  barrel = false,
) {
  const id = 'lize-' + width + '-' + run
  const count = Math.round(width / 0.197)
  const y = (v: number) => base + rise * (barrel ? Math.sqrt(1 - 0.985 * v * v) : (1 - v) ** 1.32)
  for (const s of [-1, 1]) {
    const cover = surface(id, 2, 10, (u, v) => [width * (0.5 - u), y(v), v * run])
    const uv = cover.getAttribute('uv')
    if (uv.getX(2) === 1)
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (uv.getX(i) * count) / 8, 1 - uv.getY(i) * run * 0.54)
    b.add(cover, 0, 0, z, 1, 1, 1, slate, 0, s < 0 ? pi : 0)
    for (let i = 0; i < count; i++) {
      const u = width * ((i + 0.5) / count - 0.5)
      b.box(u, y(1) - 0.069, z + s * (run - 0.184), 0.078, 0.099, 0.376, timber, 0.047 * s)
      b.pole(u, y(1) - 0.004, z + s * run, 0.123, 0.081, ash, pi / 2)
    }
    for (let j = 1; j <= 5; j++) {
      const v = (j - 0.5) / 5
      const h = y(v - 0.1) - y(v + 0.1)
      b.box(
        0,
        (y(v - 0.1) + y(v + 0.1)) * 0.5 - 0.094,
        z + s * run * v,
        width,
        0.149,
        Math.hypot(run / 5, h) + 0.038,
        timber,
        s * Math.atan2(h, run / 5),
      )
    }
    b.box(0, y(1) - 0.153, z + s * (run - 0.12), width, 0.118, 0.104, red)
  }
  for (let j = 0; j < purlins; j++) {
    const t = (2 * j) / (purlins - 1) - 1
    b.pole(0, y(Math.abs(t)) - 0.219, z + t * (run - 0.294), 0.211, width - 0.28, oak, 0, pi * 0.5)
  }
  if (!barrel) b.box(0, base + rise + 0.063, z, width + 0.19, 0.168, 0.221, ash)
}

function gable(b: Batch, s: number, z: number, length: number, base: number, rise: number) {
  for (let j = -2; j <= 2; j++) {
    const high = base + rise * (1 - 0.379 * Math.abs(j)) + 0.572,
      v = z + (j * length) / 5
    b.box(s * 8.603, (high + 3.33) / 2, v, 0.381, high - 3.33, length / 5 + 0.012, wall)
    b.box(s * 8.603, high, v, 0.49, 0.17, length / 5 + 0.06, grey)
    b.box(s * 8.603, high + 0.132, v, 0.581, 0.116, length / 5 + 0.242, ash)
    for (const k of [-1, 1])
      b.box(s * 8.603, high + 0.205, v + k * length * 0.096, 0.437, 0.098, 0.224, ash, -k * 0.31)
  }
}
function carved(b: Batch, x: number, z: number, y: number) {
  // Stepped central block with three raised bearing pads. The loop under it is open.
  b.box(x, y, z, 0.264, 0.193, 0.311, red)
  b.box(x, y + 0.149, z, 0.629, 0.122, 0.227, timber)
  for (const u of [-0.248, 0, 0.248]) b.box(x + u, y + 0.263, z, 0.142, 0.122, 0.153, red)
  for (const s of [-1, 1]) {
    const a = (j: number): P => [
      x + s * (0.103 + (0.73 * j) / 9),
      y - 0.69 + 0.626 * Math.sqrt(j / 9),
      z,
    ]
    const c = (j: number): P => [
      x + s * (0.195 + (0.501 * j) / 9),
      y - 0.208 + Math.cos((pi * j) / 9) * 0.124,
      z,
    ]
    for (let j = 0; j < 9; j++) {
      rail(b, a(j), a(j + 1), 0.086, red, 0.105)
      rail(b, c(j), c(j + 1), 0.058, timber, 0.063)
    }
    b.sphere(x + s * 0.556, y - 0.157, z, 0.143, 0.145, 0.134, brass)
  }
}
function column(b: Batch, x: number, z: number, h: number, square = false) {
  b.box(x, 0.267, z, 0.487, 0.236, 0.491, grey)
  b.pole(x, 0.396, z, 0.47, 0.093, '#888375')
  if (square) b.add(post, x, (h + 0.418) / 2, z, 1, h - 0.418, 1, oak)
  else b.pole(x, (h + 0.418) * 0.5, z, 0.397, h - 0.418, oak)
  b.pole(x, 0.486, z, 0.427, 0.081, timber)
  b.box(x, h - 0.13, z, 0.425, 0.246, 0.43, timber)
}
function screen(b: Batch, x: number, z: number, w: number, h: number) {
  b.box(x, h * 0.5 + 0.16, z, w, h, 0.115, black)
  for (let j = 0; j < 4; j++) {
    const u = x + ((j - 1.5) * w) / 4
    b.box(u, 0.838, z + 0.058, w / 4 - 0.049, 1.28, 0.089, oak)
    b.box(u, 2.14, z + 0.063, w / 4 - 0.062, 1.335, 0.061, '#69503a')
    for (let n = -2; n <= 2; n++) b.box(u + (n * w) / 22, 2.149, z + 0.106, 0.028, 1.354, 0.046, timber)
    for (const t of [1.61, 1.769, 2.504, 2.663]) b.box(u, t, z + 0.127, w * 0.235, 0.039, 0.053, red)
    b.box(u, 3.16, z + 0.073, w / 4 - 0.04, 0.702, 0.116, oak)
    b.box(u - w * 0.125, 1.858, z + 0.105, 0.065, 3.41, 0.096, red)
  }
}

function passage(b: Batch) {
  for (const s of [-1, 1]) {
    b.box(s * 5.404, 2.428, 16.74, 6.792, 4.599, 0.428, s < 0 ? westPlaster : plaster)
    b.box(s * 2.033, 2.244, 16.213, 0.313, 4.188, 1.26, plaster)
    b.box(s * 5.29, 2.32, 12.49, 6.63, 4.34, 0.312, plaster)
    b.box(s * 5.161, 2.33, 15.69, 7.132, 4.379, 0.42, wall)
    b.box(s * 1.55, 1.767, 15.912, 0.192, 3.202, 0.29, '#696057')
    b.box(s * 1.638, 1.747, 14.854, 0.156, 3.131, 1.911, oak)
    for (const h of [0.579, 1.638, 2.642]) {
      b.box(s * 1.547, h, 14.857, 0.052, 0.11, 1.889, black)
      for (let j = 0; j < 5; j++) b.sphere(s * 1.49, h, 14.096 + j * 0.373, 0.068, 0.069, 0.069, brass)
    }
    b.add(annulus, s * 1.468, 1.626, 14.331, 1, 1, 1, brass, 0, (s * pi) / 2)
    b.box(s * 1.712, 0.316, 16.717, 0.513, 0.348, 1.243, grey)
    b.pole(s * 1.712, 0.946, 16.777, 1.043, 0.328, grey, 0, pi / 2)
    for (const u of [-1, 1]) {
      b.pole(s * 1.712 + u * 0.173, 0.946, 16.777, 0.836, 0.044, '#918979', 0, pi / 2)
      b.pole(s * 1.712 + u * 0.195, 0.946, 16.777, 0.667, 0.039, '#645e55', 0, pi / 2)
      b.add(annulus, s * 1.712 + u * 0.221, 0.946, 16.777, 2.96, 2.96, 1, grey, 0, pi / 2)
    }
    b.box(s * 2.692, 2.258, 14.069, 1.322, 4.282, 3.258, plaster)
    b.box(s * 6.86, 0.231, 16.984, 3.794, 0.181, 0.149, grey)
  }
  b.box(0, 3.942, 15.777, 3.346, 1.29, 0.27, wall)
  b.box(0, 3.357, 15.941, 3.403, 0.246, 0.229, grey)
  b.box(0, 4.401, 16.455, 4.201, 0.232, 0.823, timber)
  b.box(0, 4.214, 16.437, 3.139, 0.062, 0.106, light)
  for (const x of [-5.06, -1.975, 1.975, 5.06]) column(b, x, 16.238, 4.371, true)
  for (const x of front) column(b, x, 12.125, 4.417, true)
  const x = 4.528
  b.box(x, 1.929, 16.98, 1.315, 1.079, 0.184, grey)
  b.panel(x, 1.929, 17.08, 1.158, 0.919, sign('里 择 祠', '#797c74', '#302f2c', 1.26, '500', '明　清'))
  b.box(x, 2.485, 17.012, 1.392, 0.103, 0.302, ash)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 16; j++) {
      const wire = (k: number): P => [
        (k - 8) * 1.12,
        4.082 + i * 0.091 - 0.497 * Math.sin((k * pi) / 16) + Math.sin(i * 4 + k * 0.18) * 0.128,
        17.353 + i * 0.049,
      ]
      rail(b, wire(j), wire(j + 1), 0.015, black)
    }
}

export const lize: Landmark = {
  w: 20,
  d: 36,
  h: 8.7,
  boxes,
  build(b) {
    b.ground(0, 0.142, 0, 17.6, 33.86, tile, 3.94)
    b.ground(0, 0.143, 17.464, 17.6, 1.07, tile, 4)
    b.box(0, 0.151, 0, 2.53, 0.014, 33.77, '#99958a')
    for (let j = -18; j <= 18; j++) b.box(0, 0.162, 0.877 * j, 2.528, 0.006, 0.018, '#5a554d')
    for (const s of [-1, 1]) {
      b.box(s * 8.603, 2.057, 0, 0.383, 3.875, 33.852, wall)
      b.box(s * 8.603, 3.979, 0, 0.573, 0.174, 33.861, ash)
      gable(b, s, 14.101, 5.648, 4.672, 1.715)
      gable(b, s, -0.127, 9.425, 5.687, 2.097)
      gable(b, s, -13.27, 7.31, 4.871, 1.872)
      b.box(s * 7.32, 2.571, -0.402, 2.235, 4.844, 8.311, wall)
      for (const z of [-4.4, -1.991, 1.326]) b.box(s * 7.291, 3.375, z, 2.247, 0.227, 0.335, oak)
      for (const z of [8.67, 5.69, -5.5, -8.74]) column(b, s * 6.57, z, 3.535)
      for (const z of [-7.21, 8.248]) {
        b.box(s * 7.516, 3.617, z, 2.64, 0.23, 7.468, ash, 0, s * 0.24)
        for (let i = 0; i < 4; i++)
          b.box(s * 7.483, 3.736, z + (i - 1.5) * 1.864, 2.647, 0.043, 1.867, slate, 0, s * 0.24)
        b.box(s * 6.57, 3.36, z, 0.255, 0.247, 7.427, oak)
        b.box(s * 6.57, 3.16, z, 0.115, 0.032, 6.86, light)
        b.box(s * 5.788, 0.177, z, 0.159, 0.068, 6.581, grey)
      }
      b.box(s * 2.046, 1.211, 12.638, 0.105, 2.157, 1.196, oak)
    }
    roof(b, 17.522, 14.122, 4.779, 1.662, 3.348, 5)
    roof(b, 17.488, -0.331, 5.719, 2.082, 4.697, 9)
    roof(b, 17.499, -13.165, 4.996, 1.95, 3.826, 10)
    roof(b, 12.599, 3.238, 4.536, 0.818, 1.373, 5, true)
    passage(b)
    b.box(0, 2.525, -16.714, 17.197, 4.77, 0.379, wall)
    for (const x of front) column(b, x, -10.739, 4.635)
    for (let i = 0; i < 5; i++)
      screen(b, (front[i] + front[i + 1]) / 2, -10.944, front[i + 1] - front[i], 3.45)
    b.box(0, 4.032, -10.97, 16.687, 0.887, 0.414, oak)
    b.box(0, 4.633, -10.733, 16.777, 0.247, 0.677, timber)
    for (const z of [2.45, -4.526, 4.034]) {
      const h = z > 3 ? 4.129 : 5.249
      for (const x of main) {
        column(b, x, z, h)
        carved(b, x, z, h - 0.067)
        if (z === 2.45) {
          b.box(x, 5.33, -0.971, 0.312, 0.418, 7.927, oak)
          b.box(x, 6.249, -0.351, 0.303, 0.389, 4.936, oak)
          for (const s of [-1, 1]) b.box(x, 5.793, -0.351 + s * 1.97, 0.267, 0.899, 0.284, timber)
        }
      }
      b.box(0, h + 0.372, z, 12.613, 0.237, 0.393, oak)
      b.box(0, h - 0.07, z, 12.16, 0.189, 0.248, timber)
    }
    b.box(0, 3.689, 4.213, 2.879, 1.096, 0.131, timber)
    b.panel(0, 3.689, 4.287, 2.72, 0.982, dedication)
    for (const s of [-1, 1]) {
      b.box(s * 3.977, 3.809, 3.871, 1.967, 0.049, 0.089, light)
      b.box(s * 4.095, 1.775, -4.562, 3.327, 3.21, 0.162, oak)
      screen(b, s * 4.095, -4.417, 3.385, 3.219)
    }
    b.box(-4.089, 1.434, 3.9, 1.305, 2.518, 0.46, grey)
    b.box(-4.089, 0.302, 3.9, 1.617, 0.328, 0.737, ash)
    b.panel(-4.089, 1.563, 4.144, 0.541, 1.911, tablet)
  },
}
