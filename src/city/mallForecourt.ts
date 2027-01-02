import type { Batch } from '../world/batch'
import { light, tile } from '../world/materials'
import { lantern, rail, skin, surface, tau, type LocalBox } from './landmarkShapes'
import { caption, facade, flutedGlass, glazing, interior, spill } from './mallMaterials'

const brown = '#482f21',
  gold = '#be995d',
  stone = '#ddcdb6',
  bronze = '#574c41',
  dark = '#253032'
const beds = [-21.96, -10.82, 10.82, 21.96]
const palms = [-5.07, -3.51, 3.51, 5.07]
export const plazaBoxes: LocalBox[] = [
  ...beds.map((x): LocalBox => [x, 10.09, 1.77, 1.56, 1.39]),
  ...palms.map((x): LocalBox => [x, 12.31, 0.59, 0.59, 1.18]),
]

function cycad(b: Batch, x: number, z: number, scale: number) {
  const leaf = surface('hotel-cycad', 5, 4, (u, t) => {
    const r = 0.04 + t * 0.73
    return [
      (u - 0.5) * 0.248 * Math.sin(t * Math.PI),
      Math.sin(t * Math.PI * 0.92) * 0.371 + 0.081 * t - 0.055 * Math.abs(u - 0.5),
      r,
    ]
  })
  for (let j = 0; j < 16; j++) {
    const tall = j >= 10
    skin(
      b,
      leaf,
      [x, 0.88 * scale + 0.14, z],
      [scale, (tall ? 1.54 : 0.88) * scale, (tall ? 0.66 : 1) * scale],
      ['#406337', '#587937', '#36542b', '#426623'][j % 4],
      tall ? ((j + 0.33) * tau) / 6 : (j * tau) / 10,
    )
  }
  b.pole(x, 0.77 * scale + 0.14, z, 0.124 * scale, 0.391 * scale, brown)
  for (let j = 0; j < 4; j++)
    b.pole(
      x,
      (0.07 + 0.14 * j) * scale + 0.14,
      z,
      (0.333 + 0.059 * j) * scale,
      0.144 * scale,
      j === 3 ? bronze : brown,
    )
  b.pole(x, 0.57 * scale + 0.14, z, 0.53 * scale, 0.021 * scale, gold)
  b.ao(x, z, 1.09 * scale, 0.82 * scale, 0.164)
}

export function frontage(b: Batch) {
  b.ground(0, 0.145, 11.51, 47.87, 7.8, tile, 4.15)
  for (const z of [10.98, 11.16, 14.9, 15.1]) b.ground(0, 0.151, z, 47.87, 0.064, '#868077')
  for (const x of beds) {
    // Accessible bench faces the street, with a planted back and inset foot light.
    b.box(x, 0.347, 9.91, 1.71, 0.41, 1.176, '#706761')
    b.box(x, 0.521, 9.91, 1.773, 0.113, 1.19, stone)
    b.box(x, 0.58, 9.89, 1.552, 0.026, 0.95, '#46372b')
    for (let k = 0; k < 8; k++) {
      b.sphere(
        x + ((k % 4) - 1.5) * 0.395,
        0.779 + 0.083 * Math.sin(k),
        9.67 + (k % 2) * 0.391,
        0.548,
        0.58,
        0.639,
        ['#698345', '#466637', '#506934', '#80a35a'][k % 4],
      )
      b.sphere(x + (k - 3.5) * 0.187, 0.983, 10.201, 0.143, 0.118, 0.132, k % 2 ? '#db814a' : '#f4d09a')
    }
    for (const s of [-1, 1]) b.box(x + s * 0.63, 0.338, 10.625, 0.065, 0.414, 0.398, dark)
    for (let i = 0; i < 4; i++) b.box(x, 0.594, 10.472 + i * 0.112, 1.748, 0.088, 0.096, '#89613f')
    b.box(x, 0.476, 10.523, 1.195, 0.049, 0.027, light)
    b.ao(x, 10.129, 3.315, 2.445, 0.156)
  }
  for (const x of palms) cycad(b, x, 12.31, Math.abs(x) > 4 ? 1.16 : 0.811)
}

function revolvingDoor(b: Batch) {
  // Glazed drum with brass head, radial spokes and leaves. The room
  // behind it remains outside the walkable collision boundary.
  const r = 1.316
  const y = 1.505
  for (const v of [0.229, 2.806, 2.93]) {
    b.pole(0, v, -0.638, 2.69, 0.109, v > 2.9 ? gold : bronze)
    b.pole(0, v + 0.063, -0.638, 2.634, 0.028, gold)
  }
  b.pole(0, y, -0.638, 0.095, 2.599, gold)
  for (let i = 0; i < 3; i++) {
    facade(b, 0, -0.638, (tau * (i + 0.22)) / 3, () => {
      b.box(0, y, r * 0.485, 0.038, 2.463, r * 0.97, glazing)
      b.box(0, y, r * 0.948, 0.043, 2.489, 0.044, gold)
      for (const yy of [0.312, 1.211, 2.729]) b.box(0, yy, r * 0.477, 0.033, 0.04, r * 0.958, gold)
    })
  }
  for (let i = -6; i <= 6; i++) {
    if (Math.abs(i) < 2) continue
    const a = i * 0.251
    facade(b, Math.sin(a) * r, Math.cos(a) * r - 0.638, a, () => {
      b.panel(0, y, 0, 0.334, 2.47, glazing)
      for (const yy of [0.302, 1.181, 2.709]) b.box(0, yy, 0.024, 0.354, 0.031, 0.043, gold)
      if (Math.abs(i) === 2 || Math.abs(i) === 6)
        b.box(-Math.sign(i) * 0.161, y, 0.01, 0.042, 2.48, 0.05, bronze)
    })
  }
}

export function hotelEntry(b: Batch) {
  // Front at z=11.37. The guest-room skyline, broad LED display, pendants
  // and stepped eave are visible in the straight-on photograph.
  b.box(0, 1.988, -2.062, 11.54, 3.885, 0.166, brown)
  b.panel(0, 1.921, -1.972, 8.987, 3.477, interior(false))
  b.box(0, 0.183, -0.756, 11.28, 0.103, 3.331, '#978271')
  b.box(0, 3.488, -0.994, 7.003, 0.12, 2.018, '#ad8b62')
  b.box(0, 0.679, -1.573, 5.108, 0.947, 0.473, brown)
  b.box(0, 1.154, -1.539, 5.166, 0.067, 0.519, stone)
  b.box(0, 0.94, -1.299, 4.83, 0.057, 0.021, light)
  for (const s of [-1, 1]) {
    b.box(s * 1.883, 1.336, -1.609, 0.311, 0.24, 0.043, dark)
    b.pole(s * 1.883, 1.21, -1.609, 0.054, 0.093, dark)
    b.panel(s * 2.444, 1.514, 0.008, 2.177, 2.521, glazing)
    b.panel(s * 4.94, 2.172, 0.034, 1.74, 4.055, flutedGlass())
    for (const x of [1.34, 2.44, 3.49, 4.057, 5.803])
      b.box(s * x, 1.766, 0.031, 0.066, 3.233, 0.112, bronze)
    for (const v of [0.246, 1.256, 2.895]) b.box(s * 2.415, v, 0.061, 2.237, 0.066, 0.049, gold)
    for (const j of [-1, 1]) b.box(s * 2.445 + j * 0.108, 1.437, 0.148, 0.032, 1.129, 0.083, gold)
    b.box(s * 3.777, 2.244, -0.144, 0.548, 4.187, 0.778, stone)
    b.box(s * 3.776, 0.327, -0.124, 0.619, 0.313, 0.811, bronze)
    b.box(s * 3.762, 2.518, 0.266, 0.125, 0.712, 0.083, light)
    for (let k = 0; k < 4; k++) b.box(s * 4.934, 0.561 + k, 0.049, 1.764, 0.019, 0.031, '#a4b5af')
    lantern(b, s * 2.832, 3.635, 1.902, 0.398, '#c83820')
    b.pole(s * 2.832, 4.095, 1.902, 0.023, 0.357, brown)
    b.box(s * 5.875, 2.171, -0.301, 0.146, 4.211, 1.138, stone)
    b.ground(s * 2.287, 0.177, 1.948, 5.836, 3.83, spill())
    b.panel(s * 3.75, 2.518, 0.327, 1.806, 2.752, spill())
  }
  revolvingDoor(b)
  b.box(0, 3.235, 0.071, 7.015, 0.573, 0.199, '#211813')
  b.panel(0, 3.245, 0.182, 6.755, 0.357, caption('欢迎光临　　东方广场酒店', '#fe5833'))
  b.box(0, 3.878, 0.113, 7.114, 0.724, 0.244, '#84765c')
  // Metal stepped roof and glazed lip. Nothing below the soffit bisects the axis.
  b.box(0, 4.391, 1.017, 12.316, 0.336, 3.454, bronze)
  b.box(0, 4.744, 1.175, 12.61, 0.486, 3.325, '#353834')
  b.box(0, 5.001, 1.581, 12.783, 0.081, 2.72, '#63736e')
  b.box(0, 5.083, 2.677, 13.052, 0.055, 0.978, '#b4d1c9')
  b.box(0, 4.492, 2.754, 12.427, 0.045, 0.08, gold)
  for (let j = -8; j <= 8; j++) {
    b.box(0.788 * j, 5.133, 2.702, 0.049, 0.054, 1.035, dark)
    b.box(0.712 * j, 4.214, 1.318, 0.051, 0.037, 2.757, '#978d7e')
    if (j % 2 === 0) for (const v of [0.615, 2.371]) b.pole(0.712 * j, 4.191, v, 0.114, 0.049, light)
  }
  b.ground(0, 0.163, 1.938, 5.914, 2.117, '#b4a18a')
  for (const s of [-1, 1]) b.ground(s * 2.84, 0.165, 1.941, 0.061, 2.111, '#685947')
  b.ao(0, 0.8, 13.558, 4.37, 0.169)
}

export function arcade(b: Batch) {
  // Shallow illuminated tea-and-citrus displays behind the shop glazing.
  for (let j = -2; j < 2; j++) {
    const x = (j + 0.5) * 2.64
    b.panel(x, 1.988, 0.088, 2.24, 3.185, interior(true))
    b.box(x, 0.651, 0.389, 2.247, 0.962, 0.685, brown)
    b.box(x, 1.137, 0.407, 2.277, 0.089, 0.724, stone)
    b.box(x, 0.837, 0.741, 2.217, 0.051, 0.021, gold)
    b.box(x, 3.492, 0.421, 2.296, 0.221, 0.724, bronze)
    b.box(x, 3.363, 0.457, 1.866, 0.054, 0.059, light)
    b.panel(x, 1.934, 0.783, 2.311, 3.278, glazing)
    b.ground(x, 0.171, 1.089, 3.373, 2.158, spill())
    for (const s of [-1, 1]) b.box(x + s * 1.144, 1.889, 0.769, 0.049, 3.488, 0.084, gold)
    if (j === 0) {
      for (let k = -2; k <= 2; k++) {
        const xx = x + k * 0.339
        b.pole(xx, 1.414, 0.492, 0.233, 0.478, '#77521c')
        b.pole(xx, 1.683, 0.492, 0.108, 0.155, '#694922')
        b.pole(xx, 1.76, 0.492, 0.131, 0.071, gold)
        b.box(xx, 1.411, 0.607, 0.118, 0.226, 0.023, '#e9b047')
      }
    } else if (j % 2)
      for (let k = -2; k <= 2; k++) {
        const xx = x + k * 0.357
        b.pole(xx, 1.378, 0.474, 0.235, 0.421, k % 2 ? '#3b6546' : '#7f3021')
        b.pole(xx, 1.591, 0.474, 0.244, 0.057, gold)
        b.box(xx, 1.387, 0.593, 0.108, 0.176, 0.018, '#dbc38c')
      }
    else {
      b.box(x, 1.226, 0.386, 1.716, 0.171, 0.611, '#ab7245')
      for (let k = 0; k < 17; k++)
        b.sphere(
          x + ((k % 6) - 2.5) * 0.267,
          1.36 + (k > 11 ? 0.137 : 0),
          0.376 + Math.sin(k * 3.7) * 0.136,
          0.286,
          0.277,
          0.249,
          k % 2 ? '#d7b641' : '#bec24b',
        )
    }
    b.box(x, 2.34, 0.267, 0.17, 0.061, 0.312, bronze)
    rail(b, [x, 2.381, 0.445], [x, 3.327, 0.445], 0.024, bronze)
    b.pole(x, 2.293, 0.445, 0.44, 0.094, bronze)
    b.pole(x, 2.244, 0.445, 0.394, 0.062, light)
  }
  b.box(0, 3.91, 0.44, 10.773, 0.624, 0.709, bronze)
  b.panel(0, 3.912, 0.811, 6.425, 0.421, caption('常山胡柚　　　山茶油　　　三衢茶礼', '#fcdaa1'))
}
