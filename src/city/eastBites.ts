import type { Batch } from '../world/batch'
import { surface, skin, type LocalBox } from './landmarkShapes'
import { deck } from './eastFloor'
import { clearPane, lit } from './baimaGlass'
import { dinerHeader, led, menu, redStrip, glassTint } from './eastSigns'
import { rng, sign } from '../world/materials'
const gray = '#333c44',
  gold = '#b3863e',
  white = '#eee4cc',
  wood = '#84442b',
  oak = '#c08551',
  red = '#9b201b'
export const bitesBoxes: LocalBox[] = [
  [-3.053, 5.475, 4.282, 0.248, 4.827],
  [3.053, 5.475, 4.282, 0.248, 4.827],
  [0, -2.748, 4.47, 0.731, 1.161],
  [1.761, 4.328, 0.951, 1.585, 2.396],
  [0, -4.952, 9.826, 0.912, 1.124],
  [-4.76, -3.551, 0.603, 2.188, 2.18],
  [4.76, -3.551, 0.603, 2.188, 2.18],
]
const tables = [
  [-3.457, 3.867],
  [-3.457, 1.692],
  [-3.457, -0.476],
  [3.457, 1.692],
  [3.457, -0.476],
]
for (const [x, z] of tables) {
  bitesBoxes.push([x, z, 1.756, 0.841, 0.979])
  for (const s of [-1, 1]) bitesBoxes.push([x, z + s * 0.633, 1.467, 0.379, 0.574])
}
function front(b: Batch) {
  b.box(0, 4.057, 5.523, 10.611, 2.139, 0.472, gray)
  b.box(0, 3.449, 5.663, 10.601, 0.482, 0.224, '#9f8968')
  b.box(0, 4.718, 5.77, 10.853, 1.996, 0.212, '#535b65')
  b.panel(0, 4.736, 5.887, 10.559, 1.857, dinerHeader)
  b.box(0, 5.787, 5.725, 10.927, 0.142, 1.088, gray, 0.107)
  for (let i = 0; i < 71; i++)
    b.pole(-5.366 + i * 0.153, 5.867, 5.712, 0.102, 1.087, '#535b63', Math.PI / 2 + 0.107)
  b.box(0, 3.686, 5.675, 10.686, 0.078, 0.569, '#76797a')
  b.box(0, 3.468, 5.761, 3.683, 0.389, 0.209, '#261f1e')
  b.panel(0, 3.469, 5.886, 3.59, 0.311, led)
  b.box(0, 0.178, 5.564, 3.417, 0.068, 0.884, '#8a8476')
  b.box(0, 0.215, 5.499, 1.847, 0.015, 0.864, red)
  b.box(0, 3.174, 5.435, 3.314, 0.144, 0.187, gold)
  for (const s of [-1, 1]) {
    b.panel(3.344 * s, 1.613, 5.509, 3.042, 2.672, glassTint)
    b.box(s * 5.062, 1.935, 5.46, 0.281, 3.57, 0.278, '#d4d1c5')
    b.box(1.719 * s, 1.811, 5.461, 0.175, 3.346, 0.235, '#9e7b48')
    b.box(3.346 * s, 3.084, 5.505, 3.076, 0.286, 0.148, gray)
    for (let i = 0; i < 4; i++)
      b.box(3.346 * s, 2.979 + i * 0.071, 5.608, 3.076, 0.028, 0.071, '#121719')
    for (let i = 0; i <= 4; i++) {
      b.box(s * (1.797 + i * 0.776), 1.601, 5.472, 0.07, 2.846, 0.123, gray)
      if (i === 4) break
      const x = s * (2.186 + i * 0.776)
      b.panel(x, 1.609, 5.494, 0.752, 2.764, clearPane)
      if (s === 1) {
        b.box(x, 0.739, 5.423, 0.694, 1.021, 0.033, '#cec9bd')
        for (let j = 0; j < 14; j++) b.box(x, 0.267 + j * 0.074, 5.448, 0.656, 0.014, 0.01, '#ada69a')
      }
    }
    for (const y of [0.209, 1.308, 2.928]) b.box(s * 3.343, y, 5.504, 3.122, 0.091, 0.115, gray)
    const x = 1.271 * s
    b.panel(x, 1.655, 5.478, 0.66, 2.941, clearPane)
    for (const j of [-1, 1]) {
      b.box(x + j * 0.341, 1.654, 5.493, 0.072, 2.952, 0.113, gold)
      b.box(x, 0.264 + 0.5 * (j + 1) * 2.788, 5.503, 0.691, 0.087, 0.112, gold)
    }
    b.panel(x, 2.106, 5.512, 0.192, 1.262, redStrip(s > 0 ? 1 : 0))
    b.box(x, 1.454, 5.491, 0.616, 0.166, 0.017, red)
    b.panel(x, 1.454, 5.507, 0.59, 0.125, sign('晴记小馆', red, white, 4.72))
    for (const z of [5.586, 5.828]) b.box(s * 0.928, 1.683, z, 0.051, 2.938, 0.056, '#e5b45e')
    b.box(s * 0.928, 0.249, 5.704, 0.052, 0.075, 0.267, gold)
    b.box(s * 0.928, 3.121, 5.704, 0.052, 0.075, 0.267, gold)
    b.box(s * 0.93, 1.69, 5.697, 0.018, 2.788, 0.214, clearPane)
    b.pole(s * 1.021, 1.732, 5.612, 0.045, 1.046, gold)
  }
}
function noodle(b: Batch, x: number, y: number, z: number) {
  b.pole(x, y + 0.037, z, 0.229, 0.052, white)
  const bowl = surface('east-bowl', 32, 6, (u, t) => {
    const a = u * 2 * Math.PI,
      r = 0.092 + 0.078 * Math.pow(t, 0.649)
    return [Math.sin(a) * r, t * 0.123, Math.cos(a) * r]
  })
  skin(b, bowl, [x, y + 0.021, z], [1, 1, 1], '#eee6d7')
  b.pole(x, y + 0.137, z, 0.339, 0.019, red)
  b.pole(x, y + 0.148, z, 0.314, 0.007, '#ffecd8')
  b.pole(x, y + 0.152, z, 0.299, 0.007, '#aa552e')
  const noodles = surface('east-noodles', 91, 9, (u, t) => {
    const a = u * 24,
      r = 0.086 + 0.026 * Math.sin(u * 62) + 0.011 * Math.cos(t * 2 * Math.PI)
    return [
      Math.sin(a) * r,
      0.007 * Math.sin(u * 43) + 0.009 * Math.sin(t * 2 * Math.PI),
      Math.cos(a) * r,
    ]
  })
  skin(b, noodles, [x, y + 0.163, z], [1, 1, 1], '#edd292')
  for (let i = 0; i < 28; i++) {
    const a = i * 2.416,
      r = 0.109 * Math.sqrt((i + 1) / 28)
    b.box(
      x + r * Math.cos(a),
      y + 0.161 + i * 0.00052,
      z + r * Math.sin(a),
      0.049,
      0.007,
      0.011,
      '#e2bd6d',
      0,
      a + 0.71,
    )
    if (i % 2 === 0)
      b.box(
        x + r * Math.cos(a + 0.4),
        y + 0.172,
        z + r * Math.sin(a + 0.4),
        0.022,
        0.012,
        0.019,
        i % 4 === 0 ? '#9e341f' : '#378435',
      )
  }
  for (const s of [-1, 1])
    b.box(x + 0.143 + s * 0.011, y + 0.175, z, 0.009, 0.011, 0.329, oak, 0, -0.11)
}
function steamer(b: Batch, x: number, y: number, z: number, green: boolean) {
  b.pole(x, y + 0.066, z, 0.546, 0.123, '#c99757')
  b.pole(x, y + 0.126, z, 0.493, 0.014, '#785232')
  for (const j of [-1, 1]) b.pole(x, y + 0.067 + j * 0.044, z, 0.557, 0.011, '#764932')
  const cakes = surface('east-cakes' + green, 42, 7, (u, t) => {
    const a = u * 2 * Math.PI
    const base = Math.cos(t * 1.57) * 0.056
    const r = green ? base * (1 + 0.022 * Math.cos(20 * a)) : base * (1 + 0.083 * Math.cos(9 * a + t))
    const h = green
      ? 0.041 * Math.pow(Math.sin(t * 1.57), 0.538)
      : 0.091 * Math.sin(t * 1.57) - 0.018 * Math.pow(t, 7)
    return [Math.sin(a) * r, h, Math.cos(a) * r]
  })
  for (let i = 0; i < 9; i++) {
    const a = i * 0.785398,
      u = i === 8 ? x : x + 0.173 * Math.sin(a),
      v = i === 8 ? z : z + 0.173 * Math.cos(a),
      c = green && i % 3 !== 0 ? '#577e60' : '#f4ead1'
    skin(b, cakes, [u, y + 0.131, v], [1, 1, 1], c, a)
    if (green) b.pole(u, y + 0.171, v, 0.063, 0.003, i % 3 ? '#60826a' : '#eadfca')
  }
}
function seating(b: Batch) {
  for (const [i, [x, z]] of tables.entries()) {
    b.ao(x, z, 2.608, 2.583, deck + 0.003)
    b.box(x, 0.926, z, 1.746, 0.087, 0.837, '#b77843')
    b.box(x, 0.888, z, 1.757, 0.012, 0.845, '#965f35')
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) b.box(x + s * 0.739, 0.529, z + j * 0.296, 0.076, 0.742, 0.073, gray)
      b.box(x, 0.557, z + s * 0.633, 1.463, 0.07, 0.367, wood)
      for (const j of [-1, 1]) b.box(x + j * 0.552, 0.355, z + s * 0.633, 0.103, 0.401, 0.297, gray)
    }
    if (i % 2 === 0) noodle(b, x - 0.316, 0.967, z)
    if (i % 3 !== 0) steamer(b, x + 0.169, 0.972, z + 0.112, !!(i % 2))
    b.box(x + 0.596, 1.038, z - 0.204, 0.259, 0.141, 0.167, '#aa3325')
    b.box(x + 0.596, 1.131, z - 0.204, 0.147, 0.067, 0.014, white, 0.145)
    b.pole(x + 0.574, 1.016, z + 0.132, 0.117, 0.089, white)
    b.pole(x + 0.574, 1.066, z + 0.132, 0.087, 0.021, '#a23728')
  }
}
function cooler(b: Batch) {
  const x = 1.761,
    z = 4.328
  b.box(x, 1.303, z, 0.934, 2.29, 1.562, '#224573')
  b.box(x - 0.477, 1.247, z, 0.034, 1.717, 1.411, '#b6c5c6')
  for (let i = 0; i < 5; i++) {
    const y = 0.422 + i * 0.331
    b.box(x - 0.539, y, z, 0.148, 0.034, 1.424, '#d6dcdc')
    for (let j = 0; j < 8; j++) {
      const v = z + (j - 3.5) * 0.164
      b.pole(
        x - 0.531,
        y + 0.126,
        v,
        0.113,
        0.224,
        ['#8e291f', '#bf752b', '#639071', '#427490', '#b5c9c9'][i],
      )
      b.pole(x - 0.531, y + 0.134, v, 0.12, 0.069, white)
      b.pole(x - 0.531, y + 0.243, v, 0.063, 0.033, '#37668e')
    }
  }
  b.panel(x - 0.632, 1.265, z, 1.408, 1.726, clearPane, -Math.PI / 2)
  for (const v of [z - 0.691, z, z + 0.691]) b.box(x - 0.639, 1.265, v, 0.045, 1.812, 0.036, '#3a6780')
  b.panel(x - 0.493, 2.271, z, 1.289, 0.274, sign('冷　饮', '#365789', white, 4.72), -Math.PI / 2)
}
function kitchen(b: Batch) {
  const random = rng(5481)
  b.box(0, 0.627, -2.748, 4.47, 0.937, 0.731, '#808786')
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.876
    b.box(x, 0.632, -2.365, 0.835, 0.749, 0.069, '#bac0ba')
    b.box(x, 0.889, -2.311, 0.291, 0.035, 0.046, gray)
  }
  b.box(0, 1.102, -2.745, 4.586, 0.095, 0.816, '#dadbd3')
  for (const [i, x] of [-1.773, -1.139, -0.456].entries()) steamer(b, x, 1.154, -2.679, i % 2 === 0)
  noodle(b, 0.259, 1.152, -2.583)
  b.box(1.178, 1.175, -2.631, 1.124, 0.056, 0.576, '#717370')
  for (let i = 0; i < 4; i++) {
    const x = 0.771 + i * 0.259
    for (let k = 0; k < 4; k++) b.pole(x, 1.221 + k * 0.042, -2.688, 0.233, 0.036, '#d19756')
    for (let k = 0; k < 9; k++)
      b.box(
        x + (random() - 0.5) * 0.139,
        1.368,
        -2.688 + (random() - 0.5) * 0.145,
        0.013,
        0.006,
        0.027,
        '#627143',
      )
  }
  b.pole(1.968, 1.321, -2.744, 0.164, 0.287, wood)
  for (let i = 0; i < 12; i++)
    b.pole(
      1.919 + random() * 0.095,
      1.564,
      -2.79 + random() * 0.092,
      0.011,
      0.386,
      oak,
      0,
      (random() - 0.5) * 0.213,
    )
  b.box(0, 2.609, -2.752, 4.016, 0.824, 0.146, gray)
  b.panel(0, 2.614, -2.664, 3.891, 0.776, menu)
  for (const s of [-1, 1]) {
    b.box(s * 1.453, 3.296, -2.752, 0.049, 0.649, 0.071, gray)
    b.box(s * 4.76, 1.13, -3.551, 0.596, 1.931, 2.187, wood)
    for (let i = 0; i < 4; i++) {
      b.box(s * 4.426, 0.492 + i * 0.39, -3.551, 0.192, 0.064, 2.176, oak)
      for (let j = 0; j < 7; j++)
        b.pole(s * 4.422, 0.631 + i * 0.39, -4.438 + j * 0.303, 0.163, 0.236, i % 2 ? white : '#9e682a')
    }
  }
  b.box(0, 0.607, -4.953, 9.826, 0.915, 0.906, '#868981')
  b.box(0, 1.088, -4.953, 9.851, 0.091, 0.938, '#d7d9cf')
  b.box(0, 1.946, -5.353, 2.347, 1.294, 0.116, gray)
  for (const s of [-1, 1]) {
    b.box(s * 0.566, 1.95, -5.271, 1.081, 1.159, 0.07, '#e2d9bc')
    for (let j = 0; j < 3; j++)
      b.pole(s * (2.631 + j * 0.56), 1.345, -4.822, 0.442, 0.419, j === 0 ? gray : '#abadab')
    for (let j = 0; j < 3; j++) {
      const x = s * (2.631 + j * 0.56)
      b.pole(x, 1.563, -4.822, 0.471, 0.037, '#6b7174')
      b.pole(x, 1.604, -4.822, 0.093, 0.066, gray)
      for (const side of [-1, 1]) b.box(x + side * 0.241, 1.487, -4.822, 0.048, 0.044, 0.125, gray)
    }
    b.box(s * 2.873, 2.631, -5.013, 3.357, 0.318, 0.783, '#707676')
  }
}
export function eastRestaurant(b: Batch) {
  front(b)
  b.box(0, 4.146, 0, 10.486, 1.323, 11.171, '#302f31')
  for (let i = -9; i <= 9; i++) b.box(i * 0.551, 3.469, -0.147, 0.073, 0.053, 10.883, '#191f22')
  for (let i = 0; i < 4; i++) {
    const z = -3.553 + i * 2.564
    b.box(0, 3.397, z, 2.663, 0.066, 0.124, lit)
    for (const x of [-3.465, 3.465]) b.pole(x, 3.396, z, 0.176, 0.072, lit)
  }
  for (const s of [-1, 1]) {
    b.box(s * 5.083, 1.582, 0, 0.071, 2.92, 10.79, '#d2ccbb')
    b.box(s * 5.029, 0.618, 0, 0.074, 0.938, 10.721, '#88644d')
    for (let i = -1; i <= 1; i++)
      b.panel(
        s * 5.038,
        2.315,
        0.994 + i * 2.491,
        1.318,
        0.503,
        sign(['辣肉包', '贡面', '菜粿'][i + 1], red, white, 2.62),
        (-s * Math.PI) / 2,
      )
  }
  seating(b)
  cooler(b)
  kitchen(b)
}
