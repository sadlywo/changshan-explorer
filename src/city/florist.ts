import * as T from 'three'
import { block, type Batch } from '../world/batch'
import { light, tile } from '../world/materials'
import { rail } from './landmarkShapes'
import { panel, plaster } from './facadeAtlas'
import { floristDoor } from './dajie'
import type { Lot } from './types'

const green = '#315242',
  trim = '#b49161',
  oak = '#906244'
const petal = new T.SphereGeometry(0.5, 6, 4)
const bucket = new T.CylinderGeometry(0.5, 0.33, 1, 12)
const glass = new T.MeshStandardMaterial({
  color: '#93bdb1',
  transparent: true,
  opacity: 0.135,
  roughness: 0.17,
  depthWrite: false,
})
const colours = ['#ef968b', '#eed481', '#d25461', '#ece2d6', '#c687bb', '#e8904d']
const bench = [0.72, -2.36, 3.46, 0.79] as const
function fixtures(w: number, d: number) {
  const pane = (w - floristDoor) / 2
  const walls = [
    [0, -d / 2 + 0.076, w, 0.152],
    [-w / 2 + 0.076, 0, 0.152, d],
    [w / 2 - 0.076, 0, 0.152, d],
  ]
  for (const sign of [1, -1]) walls.push([(sign * (w - pane)) / 2, d / 2 - 0.051, pane, 0.12])
  return {
    walls,
    stands: [...[-1, 1].map((s) => [s * (w / 2 - 0.65), 0.51, 0.96, d - 3.37]), [...bench]],
  }
}
export function floristBody([x, z, , w, d]: Lot) {
  const { walls, stands } = fixtures(w, d)
  for (const [u, v, a, c] of walls) block(x + u, z + v, a, c, 3.23)
  for (const [u, v, a, c] of stands) block(x + u, z + v, a, c, 1.14)
}
function bouquet(b: Batch, x: number, y: number, z: number, seed: number, size = 1) {
  const pot = ['#ac6848', '#d3c6a9', '#79908a'][seed % 3],
    h = 0.365 * size
  b.add(bucket, x, y + h / 2, z, 0.34 * size, h, 0.34 * size, pot)
  b.pole(x, y + h * 0.96, z, 0.36 * size, 0.047, pot)
  b.pole(x, y + h, z, 0.321 * size, 0.02, '#483c30')
  for (let i = 0; i < 7; i++) {
    const a = seed * 1.49 + i * 2.4
    const dx = Math.cos(a) * size,
      dz = Math.sin(a) * size
    const length = (0.3 + 0.168 * Math.sin(a * 3.6)) * size,
      r = i === 6 ? 0 : 0.18
    const px = x + dx * r,
      py = y + h + length,
      pz = z + dz * r
    rail(b, [x, y + h - 0.012, z], [px, py, pz], 0.014, '#476442')
    for (const side of [-1, 1]) {
      const spin = a + side * 0.96,
        leaf = side < 0 ? 0.12 : 0.073
      b.add(
        petal,
        x + dx * r * 0.48 + Math.cos(spin) * leaf,
        y + h + length * (side < 0 ? 0.53 : 0.33),
        z + dz * r * 0.48 + Math.sin(spin) * leaf,
        0.097 * size,
        0.033,
        0.321 * size,
        i % 2 ? '#436a32' : '#668c49',
        -0.39,
        Math.PI / 2 - spin,
        0.03,
      )
    }
    const hue = colours[(seed + (i % 3 === 0 ? 1 : 0)) % 6]
    const n = seed % 3 ? 6 : 5
    const tilt = (seed % 4) * 0.074
    for (let k = 0; k < n; k++) {
      const theta = (k * Math.PI * 2) / n + a
      b.add(
        petal,
        px + 0.052 * size * Math.sin(theta),
        py + size * (0.006 + 0.042 * tilt * Math.cos(theta)),
        pz + 0.052 * size * Math.cos(theta),
        0.086 * size,
        0.035 * size,
        0.107 * size,
        hue,
        -0.38 - tilt * Math.cos(theta),
        theta,
        0.18,
      )
    }
    b.sphere(px, py + 0.014 * size, pz, 0.068 * size, 0.052 * size, 0.068 * size, '#d29439')
  }
}
export function floristRoom(b: Batch, w: number, d: number) {
  const z = d / 2
  b.box(0, 0.052, 0.09, w, 0.114, d + 0.24, '#bbb2a2')
  b.ground(0, 0.118, 0.16, w, d + 0.28, tile, 1.2)
  b.box(0, 3.19, 0, w, 0.104, d, '#e5d8bf')
  const { walls, stands } = fixtures(w, d)
  for (const [x, v, a, c] of walls.slice(0, 3)) {
    b.box(x, 1.67, v, a, 3.22, c, plaster(), 0, 0, 0, '#eadfc7')
    b.box(x, 0.509, v, a + 0.032, 0.803, c + 0.036, green)
    b.box(x, 0.926, v, a + 0.049, 0.05, c + 0.065, trim)
  }
  for (const [x, v, a] of walls.slice(3)) {
    b.box(x, 0.263, v, a, 0.319, 0.166, green)
    b.box(x, 1.57, v, a, 2.31, 0.029, glass)
    b.box(x, 1.59, v, 0.044, 2.34, 0.154, green)
    b.box(x, 2.22, v, a, 0.047, 0.14, green)
    for (const side of [-1, 1]) b.box(x + (side * (a - 0.069)) / 2, 1.453, v, 0.094, 2.76, 0.217, green)
  }
  b.box(0, 2.98, z - 0.19, w, 0.55, 0.42, green)
  b.box(0, 2.71, z, w, 0.046, 0.125, trim)
  b.box(0, 0.133, z + 0.011, floristDoor, 0.028, 0.286, '#999989')
  b.box(0, 0.13, z - 0.67, 1.95, 0.017, 0.926, green)
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.38)
    b.box(x, 1.97, 0.6, 0.471, 0.102, 5.91, oak)
    for (let i = 0; i < 4; i++) {
      const v = -1.81 + i * 1.61
      b.box(x, 1.81, v, 0.406, 0.233, 0.07, trim)
      bouquet(b, x, 2.023, v, 7 + i + side, 0.69)
    }
    const [u, v, a, c] = stands[side === 1 ? 1 : 0]
    b.box(u, 0.351, v, a, 0.47, c, green)
    b.box(u, 0.611, v, a + 0.06, 0.085, c + 0.036, oak)
    b.box(u + side * 0.21, 0.8, v, 0.493, 0.328, c, oak)
    for (let i = 0; i < 9; i++) {
      const vz = v + (i - 4) * 0.734
      bouquet(b, u + side * 0.225, 0.967, vz, 12 + side + i, 0.79 + 0.12 * (i % 2))
      bouquet(b, u - side * 0.243, 0.656, vz, 22 - side + i, 0.91)
    }
    for (const k of [-1, 0, 1]) {
      const u = side * 1.29,
        v = k * 2.84
      b.pole(u, 2.964, v, 0.019, 0.46, green)
      b.add(bucket, u, 2.757, v, 0.34, 0.187, 0.34, trim, Math.PI)
      b.sphere(u, 2.663, v, 0.226, 0.126, 0.226, light)
    }
  }
  const [x, v, a, c] = bench
  b.box(x, 0.528, v, a, 0.81, c, oak)
  for (let s = 0; s < 28; s++)
    b.box(x + (s - 13.5) * 0.119, 0.528, v + c / 2, 0.079, 0.79, 0.054, '#b5875c')
  b.box(x, 0.951, v, a + 0.067, 0.082, c + 0.116, '#f2e4ca')
  b.box(0.91, 1.003, v + 0.094, 0.754, 0.031, 0.379, green)
  for (let i = 0; i < 5; i++) b.pole(1.62 + i * 0.125, 1.097, v, 0.096, 0.219, colours[i])
  bouquet(b, -0.419, 0.999, v, 13)
  bouquet(b, 2.097, 0.999, v, 22, 0.84)
  b.box(0, 1.957, -z + 0.19, 3.024, 1.08, 0.093, oak)
  panel(b, 21, 0, 1.957, -z + 0.242, 2.935, 0.916)
  for (let i = -2; i <= 2; i++) b.box(0, 3.061, i * 2.17, w - 0.2, 0.156, 0.146, oak)
  b.ao(x, v, a * 1.59, c * 2.61, 0.14)
}
