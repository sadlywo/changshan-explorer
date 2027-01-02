import * as T from 'three'
import type { Batch } from '../world/batch'
import { rng, sign, canvas } from '../world/materials'
import { rail, type LocalBox } from './landmarkShapes'
import { base, rise, flight, steps, top } from './baimaFloor'
import { lit, copper, marble, tapestry, carpet } from './baimaGlass'
const bone = '#f6ead5',
  ivory = '#ded1b9',
  oak = '#c39863',
  dark = '#614131',
  ink = '#383337'
const half = Math.PI / 2
// No corridor overlaps a walkable shop directly below. The downstairs
// partitions and upstairs walls can share the same horizontal physics world.
const walls: LocalBox[] = [
  [4.4, -5.04, 12.76, 0.2, 4.42],
  [10.69, 0, 0.2, 10.4, 4.46],
  [1.87, 1.74, 0.18, 6.74, 4.42],
  [7.29, -1.56, 6.92, 0.19, 4.41],
  [3.84, -3.31, 0.2, 3.44, 4.26],
  [-16.08, 0, 0.21, 10.38, 8.65],
  [-10.8, 1.76, 0.16, 6.79, 8.59],
  [-5.48, 1.77, 0.16, 6.88, 8.59],
  [-13.32, -5.02, 5.61, 0.17, 8.3],
  [-6.24, -5.02, 9.42, 0.17, 8.3],
  [-14.48, -1.56, 3.14, 0.2, 8.58],
  [-10.771, -1.56, 0.99, 0.2, 8.58],
  [-4.617, -1.56, 8.371, 0.2, 8.58],
  [1.115, -1.56, 1.45, 0.2, 8.58],
]
export const roomBlocks: LocalBox[] = [
  ...walls,
  [-10.8, 5.14, 10.83, 0.19, 8.6],
  [-2.1, -1.56, 7.89, 0.23, 8.52],
  [2.71, 5.15, 1.97, 0.22, 4.43],
  [8.41, 5.15, 4.87, 0.22, 4.43],
  [9.59, 1.99, 1.89, 4.26, 2.46],
  [7.33, -0.945, 6.05, 1.09, 2.96],
  [2.465, 1.423, 1.034, 2.706, 1.29],
  [2.41, 3.61, 0.498, 0.434, 1.44],
  [2.32, 3.163, 0.714, 0.067, 4.16],
  [6.39, 0.48, 0.986, 0.98, 0.83],
  [7.45, 1.83, 1.13, 1.16, 1.3],
  [-6.695, 1.87, 2.45, 2.25, 2.09],
  [-7.936, 4.08, 1.18, 1.17, 1.77],
  [-10.51, 1.7, 0.5, 4.91, 2.69],
  [-14.042, 4.436, 3.865, 1.185, 3.16],
  [-15.67, 1.26, 0.73, 4.4, 1.36],
]

function plant(b: Batch, x: number, y: number, z: number, h = 1) {
  b.pole(x, y + 0.19 * h, z, 0.42 * h, 0.39 * h, '#d6c6a7')
  b.pole(x, y + 0.4 * h, z, 0.432 * h, 0.036 * h, dark)
  const r = rng(Math.round((x + z) * 102))
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      u = x + 0.29 * h * Math.cos(a),
      v = z + 0.29 * h * Math.sin(a),
      t = y + h * (0.63 + r() * 0.582)
    rail(b, [x, y + h * 0.4, z], [u, t, v], 0.012 * h, '#636341')
    b.sphere(u, t, v, h * 0.237, h * 0.176, h * 0.218, i % 2 ? '#607238' : '#80904d')
  }
}
function seat(b: Batch, x: number, z: number, y: number, c: string) {
  b.pole(x, y + 0.09, z, 0.514, 0.148, ink)
  b.pole(x, y + 0.25, z, 0.91, 0.33, c)
  b.pole(x, y + 0.429, z, 0.829, 0.071, ivory)
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.324
    b.box(x + 0.405 * Math.sin(a), y + 0.551, z + 0.405 * Math.cos(a), 0.178, 0.521, 0.124, c, 0, a)
  }
  b.box(x, y + 0.618, z + 0.22, 0.404, 0.327, 0.154, '#8c7769', 0.19, 0, 0.152)
}
function table(b: Batch, x: number, z: number, y: number) {
  b.pole(x, y + 0.281, z, 0.362, 0.495, ink)
  for (let j = 0; j < 16; j++)
    b.pole(
      x + 0.187 * Math.sin(j * 0.393),
      y + 0.268,
      z + 0.187 * Math.cos(j * 0.393),
      0.054,
      0.531,
      copper,
    )
  b.pole(x, y + 0.548, z, 0.93, 0.045, oak)
  b.pole(x, y + 0.575, z, 0.92, 0.027, bone)
  b.pole(x, y + 0.667, z, 0.165, 0.166, dark)
  for (let k = 0; k < 5; k++) {
    rail(b, [x, y + 0.753, z], [x + 0.066 * (k - 2), y + 0.97, z + 0.049 * Math.cos(k)], 0.009, oak)
    b.sphere(x + 0.066 * (k - 2), y + 0.97, z + 0.049 * Math.cos(k), 0.085, 0.085, 0.058, ivory)
  }
}
function lounge(b: Batch) {
  b.box(6.27, base - 0.073, -0.006, 8.98, 0.144, 10.37, ivory)
  b.ground(6.27, base, 0, 8.92, 10.25, marble)
  b.box(6.33, 4.399, 0, 9.031, 0.28, 10.4, bone)
  // The rear wall is a lit bookcase beneath a four-bay light well.
  b.box(7.04, 2.11, -1.31, 6.42, 3.776, 0.19, oak)
  for (let i = 0; i < 5; i++) {
    const x = 4.111 + i * 1.445
    b.box(x, 2.098, -1.092, 0.109, 3.624, 0.46, oak)
    b.box(x, 4.108, -0.126, 0.115, 0.32, 2.641, ivory)
    if (i !== 4) b.box(x + 0.72, 4.229, -0.126, 1.354, 0.034, 2.285, lit)
  }
  const random = rng(594),
    colors = ['#7d5244', '#405159', '#cfb383', '#e7ddc2', '#7d8386', '#624438', '#965434']
  for (let i = 0; i < 5; i++) {
    const y = 0.51 + i * 0.683
    b.box(7, y, -1.04, 5.893, 0.068, 0.454, ivory)
    b.box(7, y - 0.042, -1.007, 5.792, 0.019, 0.259, lit)
    for (let j = 0; j < 4; j++) {
      let x = 4.247 + j * 1.445
      if (i === 0) {
        plant(b, x + 0.54, y, -1.017, 0.41)
        continue
      }
      for (let n = 0; n < 3 + ((j + i) % 4); n++) {
        const h = 0.22 + 0.183 * random(),
          w = 0.043 + 0.084 * random()
        b.box(
          x,
          y + 0.032 + h / 2,
          -1.031,
          w,
          h,
          0.221,
          colors[Math.floor(random() * 7)],
          0,
          0,
          n === 0 ? -0.133 : 0,
        )
        b.box(x, y + 0.1, -0.916, w * 0.84, 0.019, 0.008, bone)
        x += w + 0.019
      }
      const xx = 5.148 + j * 1.445
      b.box(xx, y + 0.204, -1.064, 0.409, 0.349, 0.051, dark)
      b.panel(
        xx,
        y + 0.205,
        -1.031,
        0.358,
        0.308,
        sign(['常山港', '天马', '胡柚', '文峰塔'][j], colors[i], bone, 1.23),
      )
    }
  }
  for (const [x, z] of [[7.437, 1.854]]) seat(b, x, z, base, '#765f56')
  table(b, 6.39, 0.48, base)
  b.box(2.464, 0.482, 1.426, 0.997, 0.57, 2.622, ivory)
  b.box(2.078, 0.884, 1.48, 0.21, 0.765, 2.706, oak)
  for (let i = -1; i <= 1; i++)
    b.box(
      2.322,
      0.969,
      1.43 + i * 0.56,
      0.292,
      0.523,
      0.451,
      i ? '#ae8973' : '#675956',
      0,
      0.117,
      -0.166,
    )
  plant(b, 2.392, base, 3.65, 1.16)
  for (let j = 0; j < 7; j++) b.box(1.999 + j * 0.119, 2.251, 3.163, 0.038, 3.976, 0.052, copper)
  for (let j = 0; j < 3; j++) {
    const x = 4.682 + j * 0.637,
      z = 2.01 + j * 0.727,
      h = 3.044 - 0.12 * j
    b.pole(x, 3.832, z, 0.034, 0.846, dark)
    for (let i = 0; i < 6; i++)
      b.sphere(x, h + 0.18 * i, z, i % 2 ? 0.23 : 0.32, 0.235, i % 2 ? 0.23 : 0.32, lit)
  }
  // Walnut crosses, inset strip lighting, two desktops and a luggage stand.
  b.box(10.515, 2.012, 1.862, 0.109, 3.697, 5.35, '#735043')
  b.box(10.447, 2.33, 1.862, 0.043, 0.042, 5.358, lit)
  b.box(10.447, 2.001, 0.86, 0.043, 3.73, 0.038, lit)
  b.box(9.032, 0.617, 1.88, 0.737, 0.884, 3.994, ivory)
  for (const z of [0.83, 2.937]) {
    b.box(9.028, 1.185, z, 0.802, 0.302, 1.873, bone)
    b.box(9.322, 1.426, z, 0.083, 0.333, 0.595, ink)
    b.box(9.274, 1.43, z, 0.017, 0.295, 0.561, '#b8ada2')
  }
  plant(b, 9.203, base, 4.543, 1.18)
  b.box(9.011, 1.076, 1.898, 0.978, 0.041, 4.118, copper)
  plant(b, 8.789, 1.092, 1.859, 0.32)
  for (const z of [-0.71, 0.665]) b.pole(9.487, 3.681, z, 0.019, 1.182, ink)
  b.box(9.53, 2.89, -0.023, 0.074, 0.408, 1.606, dark)
  b.panel(9.487, 2.892, -0.023, 1.58, 0.364, sign('前 台', '#795447', bone, 4.23), -half)
  b.ao(9.025, 1.917, 2.45, 5.67, base + 0.01)
  b.ao(6.24, 0.46, 1.71, 1.56, base + 0.01)
  b.ao(7.415, 1.812, 1.74, 1.79, base + 0.01)
}
function ascent(b: Batch) {
  // Start beside the rear screen. The stair is not projected under a shop.
  b.box(2.793, 0.093, -3.169, 2.163, 0.184, 3.891, ivory)
  const step = flight / steps
  for (let j = 0; j < steps; j++) {
    const x = 1.8 - step * (j + 0.5),
      y = base + (rise * (j + 1)) / steps
    b.box(x, y / 2, -3.27, step, y, 3.195, '#9e8268')
    b.box(x, y - 0.021, -3.27, step + 0.036, 0.05, 3.206, ivory)
    b.box(x + step * 0.46, y + 0.01, -3.27, 0.033, 0.012, 3.11, '#614438')
    if (j % 4 === 0) b.box(x, y + 0.082, -1.69, 0.19, 0.054, 0.022, lit)
  }
  for (const z of [-1.731, -4.78]) {
    rail(b, [1.8, base + 1.027, z], [1.8 - flight, top + 1.027, z], 0.074, dark)
    for (let i = 0; i < 9; i++)
      b.box(1.8 - (i * flight) / 8, 1.117 + (rise * i) / 8, z, 0.048, 0.154, 0.137, copper)
  }
  b.box(-1, 8.42, -3.25, 9.82, 0.423, 3.496, bone)
  b.panel(2.847, 2.382, -4.897, 1.53, 0.39, sign('←  二楼客房', '#66432c', bone, 4.22))
  b.box(2.887, 3.517, -1.56, 1.874, 1.621, 0.186, bone)
  b.panel(2.878, 2.977, -1.43, 1.248, 0.372, sign('客房 ↑', '#66432c', bone, 3.5))
  b.box(-10.653, top - 0.126, -3.281, 11.028, 0.242, 3.485, '#756456')
  b.ground(-10.618, top + 0.002, -3.295, 10.889, 3.489, carpet)
  b.box(-10.584, top + 0.061, -4.804, 10.761, 0.146, 0.089, dark)
  for (let i = 0; i < 3; i++) {
    const x = -13.791 + i * 3.47
    b.box(x, 6.147, -4.799, 1.068, 0.703, 0.077, oak)
    b.panel(x, 6.147, -4.751, 1.01, 0.642, tapestry)
  }
  b.box(-6.9, 6.117, -1.713, 3.38, 3.169, 0.093, '#cc8844')
  b.box(-14.526, 6.107, -1.713, 3.105, 3.156, 0.093, '#dc984b')
  b.box(-10.63, 7.626, -3.21, 10.987, 0.218, 3.68, bone)
  b.box(-10.63, 6.028, -4.888, 10.92, 2.991, 0.091, '#678496')
  for (let i = 0; i < 6; i++) {
    const u = -5.66 - 1.857 * i
    b.box(u, 6, -4.814, 0.031, 2.996, 0.022, lit)
    b.box(u, 7.492, -3.267, 0.033, 0.023, 3.188, lit)
  }
  b.box(-10.526, 6.028, -1.672, 0.398, 2.99, 0.088, oak)
  for (const [u, t] of [
    [-9.518, '201'],
    [-12.085, '洗衣房'],
  ] as [number, string][]) {
    for (const s of [-1, 1]) {
      b.box(u + s * 0.772, 5.897, -1.579, 0.135, 2.677, 0.38, copper)
      b.box(u + s * 0.887, 6.025, -1.809, 0.029, 2.996, 0.031, lit)
    }
    b.box(u, 7.179, -1.55, 1.708, 0.921, 0.31, oak)
    b.panel(u, 6.945, -1.728, 1.102, 0.342, sign(t, dark, bone, 3.4), Math.PI)
  }
  b.panel(-15.955, 6.106, -3.27, 1.882, 0.478, sign('楼梯 · 大堂', dark, bone, 4.23), half)
}
const screen = new T.MeshStandardMaterial({
  map: canvas(768, 415, (g) => {
    const grad = g.createLinearGradient(0, 0, 600, 400)
    grad.addColorStop(0, '#1c1930')
    grad.addColorStop(1, '#337987')
    g.fillStyle = grad
    g.fillRect(0, 0, 768, 415)
    g.fillStyle = 'white'
    g.font = 'bold 36px Microsoft YaHei'
    g.fillText('常山   ·   山水之间', 50, 78)
    for (let i = 0; i < 6; i++) {
      const x = 54 + 224 * (i % 3),
        y = i < 3 ? 114 : 242
      g.fillStyle = ['#b74c29', '#238684', '#b58953', '#5180a3', '#84749c', '#207cac'][i]
      g.fillRect(x, y, 202, 110)
      g.font = '29px Microsoft YaHei'
      g.fillStyle = '#fff'
      g.fillText(['山水', '古建', '街巷', '美食', '乡野', '出行'][i], x + 21, y + 68)
    }
  }),
})
function room(b: Batch) {
  for (let j = 0; j < 2; j++) {
    const x = -8.08 - 5.4 * j
    b.box(x, top - 0.16, 1.794, 5.41, 0.31, 6.72, oak)
    b.box(x, 7.77, 1.77, 5.397, 0.176, 6.68, bone)
    for (let i = -1; i <= 1; i++) {
      b.box(x + 1.748 * i, 7.623, 1.865, 0.42, 0.077, 0.42, lit)
    }
  }
  for (let j = 0; j < 26; j++)
    b.box(-10.611 + 0.198 * j, top, 1.751, 0.194, 0.02, 6.548, j % 3 ? '#c69b6b' : '#cfa776')
  for (const s of [-1, 1]) {
    b.box(-8.1 + s * 2.254, 7.453, 1.765, 0.752, 0.334, 6.568, bone)
    b.box(-8.1 + s * 1.869, 7.601, 1.765, 0.057, 0.061, 6.554, lit)
    b.box(-8.1, 7.452, 1.767 + s * 2.964, 4.472, 0.336, 0.596, ivory)
    b.box(-8.1, 7.609, 1.767 + s * 2.652, 3.78, 0.061, 0.057, lit)
    for (let j = 0; j < 10; j++)
      b.pole(
        -8.1 + s * (1.559 + 0.092 * j),
        6.051,
        4.884 + (j % 2) * 0.058,
        0.139,
        3.02,
        j % 2 ? '#bcb0a1' : '#d6c8b1',
      )
    b.pole(-6.108, 6.851, 1.808 + s * 1.381, 0.012, 1.18, copper)
    b.sphere(-6.108, 6.227, 1.808 + s * 1.381, 0.256, 0.252, 0.256, lit)
    b.box(-5.936, 4.858, 1.808 + s * 1.378, 0.612, 0.581, 0.53, dark)
    b.box(-6.259, 4.926, 1.808 + s * 1.378, 0.03, 0.15, 0.493, oak)
  }
  b.box(-7.736, 6.233, -1.404, 1.82, 1.059, 0.063, dark)
  b.panel(-7.736, 6.233, -1.368, 1.7, 0.943, tapestry)
  for (const z of [0.34, 3.232]) {
    b.box(-5.79, 5.482, z, 0.089, 0.151, 0.265, ink)
    b.box(-6.002, 5.191, z, 0.221, 0.05, 0.161, ivory)
    b.box(-6.029, 5.217, z, 0.147, 0.02, 0.136, dark)
  }
  for (const z of [-0.64, -0.31]) {
    b.pole(-10.366, 5.534, z, 0.1, 0.25, '#8ca99c')
    b.pole(-10.366, 5.694, z, 0.053, 0.064, ink)
  }
  b.box(-10.325, 5.439, 4.198, 0.286, 0.076, 0.136, ink, 0, -0.174)
  b.box(-5.645, 6.038, 1.784, 0.125, 2.984, 6.322, oak)
  b.box(-5.77, 5.21, 1.788, 0.145, 1.291, 2.48, ivory)
  b.box(-6.886, 4.712, 1.807, 2.23, 0.301, 2.011, dark)
  b.box(-6.886, 4.979, 1.807, 2.208, 0.225, 2.034, '#fff8ed')
  b.box(-7.149, 5.114, 1.807, 1.854, 0.169, 2.188, '#fffdf2')
  for (const s of [-1, 1]) {
    b.box(-7.091, 4.98, 1.809 + s * 1.041, 1.961, 0.415, 0.121, '#f3ebde')
    for (const j of [0, 1])
      b.sphere(
        -6.055 - 0.217 * j,
        5.328 - 0.04 * j,
        1.809 + s * 0.509,
        0.511,
        0.493,
        1.068,
        j ? '#fffdf7' : '#ebded0',
      )
  }
  b.box(-6.419, 5.211, 1.807, 0.261, 0.062, 2.171, '#f9f7ee', 0, 0.04)
  b.ao(-6.97, 1.83, 4.03, 3.32, top + 0.013)
  b.box(-10.581, 6.069, 1.991, 0.217, 1.28, 2.417, oak)
  b.box(-10.455, 6.083, 1.976, 0.137, 0.963, 1.752, ink)
  b.panel(-10.377, 6.083, 1.976, 1.7, 0.91, screen, half)
  b.box(-10.348, 5.366, 3.955, 0.607, 0.086, 1.419, dark)
  b.box(-10.46, 4.994, -0.413, 0.48, 0.84, 1.62, dark)
  table(b, -8.11, 4.014, top)
  seat(b, -7.012, 4.096, top, '#938f8b')
}
function laundryRoom(b: Batch) {
  b.ground(-13.467, top + 0.003, 1.741, 5.23, 6.546, marble)
  b.box(-15.878, 6.183, 1.871, 0.103, 1.352, 2.242, ivory)
  b.panel(-15.82, 6.183, 1.871, 2.134, 1.219, tapestry, half)
  for (let j = 0; j < 4; j++)
    b.box(-15.538, 5.414 + 0.119 * j, 2.415, 0.503, 0.122, 0.793, j % 2 ? bone : ivory)
  b.box(-13.47, 6, 4.842, 5.13, 3.169, 0.524, oak)
  b.box(-15.704, 4.919, 1.65, 0.511, 0.713, 5.698, ivory)
  b.box(-15.589, 5.299, 1.65, 0.76, 0.075, 5.715, oak)
  for (const u of [-14.486, -13.517]) {
    for (let i = 0; i < 2; i++) {
      const y = top + 0.634 + i * 1.194
      b.box(u, y, 4.247, 0.938, 1.181, 0.945, '#888885')
      b.pole(u, y, 3.747, 0.749, 0.113, ink, half)
      b.pole(u, y, 3.67, 0.659, 0.072, '#dbdad5', half)
      b.pole(u, y, 3.616, 0.572, 0.06, '#344452', half)
      b.sphere(u - 0.128, y + 0.098, 3.576, 0.062, 0.131, 0.037, '#96b4b8')
      b.box(u, y + 0.483, 3.758, 0.917, 0.128, 0.041, ink)
      b.box(u + 0.181, y + 0.483, 3.733, 0.261, 0.044, 0.02, '#7ac2ce')
    }
  }
  for (let j = 0; j < 5; j++) b.box(-15.477, top + 0.53 * j, 4.153, 0.973, 0.056, 1.003, oak)
  b.box(-11.959, 5.093, 4.449, 1.704, 0.098, 0.926, oak)
  for (let j = 0; j < 5; j++) {
    const u = -12.341 + j * 0.156
    for (const s of [-1, 1]) rail(b, [u, 6.649, 4.147], [u, 6.45, 4.147 + s * 0.271], 0.027, dark)
    b.pole(u, 6.724, 4.147, 0.012, 0.178, dark)
  }
  b.box(-11.937, 6.834, 4.147, 1.85, 0.036, 0.04, dark)
  b.panel(-14.015, 7.192, 3.692, 1.202, 0.331, sign('洗 烘 区', dark, bone, 3.6), Math.PI)
}
export function innRooms(b: Batch) {
  for (const [u, v, w, d, h] of walls) {
    b.box(u, h / 2, v, w, h, d, bone)
    b.box(u, 0.259, v, w + 0.037, 0.152, d + 0.033, dark)
  }
  // Tall balustrade separates the diagonal flight from the stockroom below.
  b.box(-1.813, 4.319, -1.56, 7.184, 8.613, 0.231, ivory)
  b.box(4.335, 5.13, -1.564, 5.597, 1.34, 0.223, ivory)
  b.box(-5.4, 6.52, 1.741, 0.163, 4.14, 6.786, bone)
  lounge(b)
  ascent(b)
  room(b)
  laundryRoom(b)
}
