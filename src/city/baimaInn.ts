import { Matrix4 } from 'three'
import { type Batch } from '../world/batch'
import { glass, sign, tile, wall, rng } from '../world/materials'
import { streetTree } from './canopy'
import { type Landmark, type LocalBox, rail } from './landmarkShapes'
import { blueGlass, clearPane, innLettering, lit, copper } from './baimaGlass'
import { innRooms, roomBlocks } from './baimaRooms'
import { shopBlocks, sideShops } from './baimaShops'

const frame = '#354047',
  cream = '#dfd6bf',
  sill = '#aba28f',
  bronze = '#654738'
function roomsAbove(b: Batch) {
  const r = rng(7602)
  b.box(0, 13.08, 0, 50.35, 8.78, 10.21, wall)
  b.box(0, 8.729, -5.1, 50.37, 17.45, 0.19, cream)
  for (const s of [-1, 1]) {
    b.box(s * 25.1, 8.73, 0, 0.21, 17.46, 10.41, wall)
    b.box(s * 25.13, 17.71, 0, 0.25, 0.53, 10.61, sill)
    for (const z of [-5.04, 5.04]) b.box(s * 25.09, 9, z, 0.32, 17.9, 0.39, cream)
  }
  b.box(0, 4.92, 5.09, 50.4, 0.78, 0.38, '#827465')
  b.box(0, 5.37, 5.25, 50.59, 0.17, 0.53, '#8f877a')
  b.box(0, 5.49, 5.33, 50.46, 0.072, 0.26, sill)
  b.box(0, 17.56, 0, 50.51, 0.24, 10.86, sill)
  for (const x of [-24.85, 24.85]) b.box(x, 17.99, 0, 0.17, 0.63, 9.95, frame)
  for (let j = 0; j < 3; j++) {
    const y = 7.06 + 4.034 * j
    if (j) b.box(0, y - 2, 5.18, 50.4, 0.97, 0.31, cream)
    b.box(0, y - 1.583, 5.24, 50.4, 0.098, 0.36, sill)
    b.box(0, y + 1.56, 5.18, 50.4, 0.151, 0.34, '#bfb39e')
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 3.6
      b.box(x, y, 5.24, 0.272, 3.13, 0.31, cream)
      for (const s of [-1, 1]) {
        const u = x + 0.897 * s
        const open = j === 0 && u > -16.2 && u < -5.4
        if (open) b.panel(u, y, 5.15, 1.51, 3.1, clearPane)
        else b.panel(u, y, 5.15, 1.53, 3.12, blueGlass(Math.floor(r() * 8)))
        if (!open && !j) b.box(u, y, 5.022, 1.53, 3.14, 0.122, '#473f34')
        for (const k of [-1, 1]) {
          b.box(u + k * 0.752, y, 5.18, 0.067, 3.11, 0.117, frame)
          b.box(u, y + k * 0.456, 5.186, 1.524, 0.053, 0.076, frame)
          b.box(u + k * 0.08, y + k * 0.987, 5.18, 0.042, 1.054, 0.052, frame)
        }
        b.box(u + (r() > 0.5 ? 0.079 : -0.079), y, 5.18, 0.043, 0.9, 0.061, frame)
        if (!open && r() > 0.87) {
          b.box(u + 0.34, y, 5.295, 0.844, 0.901, 0.049, frame, 0, -0.226)
          b.box(u + 0.34, y, 5.333, 0.773, 0.809, 0.012, glass[2], 0, -0.226)
        }
        b.box(u, y, -5.206, 1.48, 2.67, 0.079, glass[i % 4])
        b.box(u, y, -5.25, 1.49, 0.099, 0.052, sill)
      }
    }
  }
  for (let i = -7; i <= 7; i++) b.box(3.6 * i, 11.53, 5.385, 0.3, 12.2, 0.41, cream)
  b.box(0, 17.014, 5.235, 50.4, 0.844, 0.32, cream)
  for (let i = -63; i < 64; i++) b.box(i * 0.392, 17.27, 5.44, 0.12, 0.65, 0.31, '#c5baa2')
  for (const s of [-1, 1]) {
    b.box(0, 17.91, 5.01 * s, 50.13, 0.32, 0.31, sill)
    b.box(0, 18.633, 5.01 * s, 49.61, 0.232, 0.217, '#8e877d')
    for (let i = -13; i <= 13; i++) {
      b.box(i * 1.86, 18.32, s * 5, 0.123, 0.73, 0.14, '#817e76')
      if (s === 1) b.box(i * 1.86, 18.54, 0, 0.062, 0.091, 10.05, '#8e877d')
    }
  }
}
function porch(b: Batch) {
  // Gridded soffit, recessed entrance and the secondary doorway at the left.
  b.box(3.6, 4.01, 5.15, 14.41, 1.49, 0.43, '#695749')
  for (let j = 0; j < 9; j++) b.box(3.6, 3.392 + j * 0.151, 5.392, 14.35, 0.047, 0.016, bronze)
  b.box(3.6, 3.65, 6.9, 14.4, 0.593, 3.204, copper)
  b.box(3.6, 3.927, 6.9, 14.58, 0.044, 3.284, '#d6a772')
  b.box(3.6, 3.367, 6.9, 14.51, 0.058, 3.254, '#895d3e')
  for (let i = 0; i < 12; i++) {
    const u = (i - 5.5) * 1.2 + 3.6
    b.box(u, 3.638, 8.516, 1.18, 0.478, 0.019, i % 3 === 0 ? '#b5825a' : '#b07649')
    for (let j = 0; j < 4; j++) {
      const z = 5.67 + j * 0.795
      b.box(u, 3.318, z, 1.151, 0.048, 0.752, '#f3e7ce')
      for (const s of [-1, 1])
        if (j === 3 || i % 3 === 0) b.pole(u + 0.394 * s, 3.274, z, 0.079, 0.06, lit)
    }
  }
  for (let j = 0; j < 7; j++) b.box(0.18 + 0.982 * j, 4.373, 5.981, 0.029, 0.93, 0.073, bronze)
  innLettering(b)
  b.box(3.61, 4.492, 5.49, 7.44, 0.064, 0.961, bronze)
  b.box(1.76, 1.787, 5.21, 0.473, 3.34, 0.42, copper)
  b.box(7.049, 1.787, 5.21, 0.401, 3.34, 0.42, copper)
  b.box(4.45, 3.036, 5.155, 12.54, 0.053, 0.128, copper)
  for (const [x, w] of [
    [2.808, 1.74],
    [6.45, 0.83],
    [9.01, 3.508],
  ]) {
    b.panel(x, 1.718, 5.218, w, 3.032, clearPane)
    b.box(x, 0.238, 5.202, w, 0.058, 0.064, copper)
    b.box(x, 1.17, 5.239, w, 0.036, 0.017, '#fcf2d5')
  }
  for (const s of [-1, 1]) {
    b.box(4.851 + s * 1.19, 1.579, 5.21, 0.07, 2.796, 0.085, bronze)
    b.box(4.85 + s * 1.284, 1.31, 5.302, 0.041, 0.637, 0.054, copper)
  }
  // Closed side doors between the green storefront and the lobby.
  b.box(0, 1.682, 5.169, 3.567, 3.28, 0.39, '#745b42')
  for (const s of [-1, 1]) {
    b.box(s * 0.501, 1.426, 5.382, 0.954, 2.401, 0.051, bronze)
    b.box(s * 0.501, 1.485, 5.411, 0.817, 2.221, 0.011, glass[3])
    b.pole(s * 0.151, 1.305, 5.456, 0.025, 0.429, copper)
    b.box(s * 1.316, 1.642, 5.396, 0.532, 2.864, 0.053, '#ad2420')
    for (let k = 0; k < 9; k++)
      b.box(s * 1.316, 2.798 - k * 0.296, 0.01 + 5.423, k % 3 ? 0.339 : 0.47, 0.067, 0.01, '#eda449')
  }
  b.box(0, 2.977, 5.445, 2.096, 0.2, 0.09, copper)
  for (let j = 0; j < 3; j++)
    b.box(4.436, 0.127 + 0.021 * j, 5.555 - 0.119 * j, 12.66, 0.036, 0.26, '#877f72')
  b.box(12.59, 2.236, 5, 3.568, 4.4, 0.247, '#807972')
  b.box(12.59, 1.396, 5.16, 3.244, 2.472, 0.11, glass[3])
  b.box(12.59, 3.633, 5.229, 3.244, 1.698, 0.17, frame)
  for (let j = -4; j <= 4; j++) b.box(12.59, 3.679 + j * 0.177, 5.341, 3.24, 0.072, 0.107, sill)
  b.panel(14.12, 2.491, 5.412, 0.378, 0.22, sign('76', '#225784', '#fff', 1.72))
}
const trees = [-21, -10.79, 12.88, 22.5]
const boxes: LocalBox[] = [
  ...roomBlocks,
  ...shopBlocks,
  ...trees.map((u): LocalBox => [u, 8.77, 0.53, 0.52, 6]),
]
export const aifei: Landmark = {
  w: 50.4,
  d: 10.4,
  h: 18.8,
  boxes,
  build(b) {
    roomsAbove(b)
    porch(b)
    innRooms(b)
    sideShops(b)
    b.ground(0, 0.136, 6.95, 50.48, 4.14, tile, 3.46)
    for (let i = -8; i <= 8; i++) b.box(i * 2.96, 0.143, 7.549, 0.074, 0.009, 2.84, '#ece1c9')
    for (const z of [6.13, 8.91]) b.box(0, 0.143, z, 50.4, 0.009, 0.089, '#e3d7c6')
    for (const x of trees) {
      const origin = b.parent.clone()
      b.parent.multiply(new Matrix4().makeTranslation(x, 0, 8.77))
      streetTree(b, Math.round(13002 + x), true)
      b.parent.copy(origin)
    }
    for (const u of [-19, 16]) rail(b, [u, 17.9, -5.02], [u, 18.53, -4.3], 0.102, frame)
  },
}
