import { makeCar } from '../vehicles/car'
import type { Batch } from '../world/batch'
import { leaves, light, road, sign, tile, glass } from '../world/materials'
import { rail, type LocalBox } from './landmarkShapes'

const white = '#ecece0',
  blue = '#1f4264',
  steel = '#86949a',
  frame = '#34464a',
  rubber = '#23282b',
  yellow = '#daab47'
const laneY = 0.143
const laneZ = 26.47
const busX = -21.77
const taxiX = 18.61
const poleZ = 20.06
export const forecourtBoxes: LocalBox[] = [
  [busX, laneZ, 9.06, 2.52, 3.22],
  [taxiX, laneZ, 3.86, 1.87, 1.83],
]
for (const s of [-1, 1]) {
  for (let j = 0; j < 10; j++)
    forecourtBoxes.push([s * (5.584 + 3.551 * j), 23.183, 0.168, 0.168, 0.578])
  forecourtBoxes.push([s * 19.81, poleZ + 0.29, 7.73, 0.91, 2.99])
  for (const x of [11.77, 27.8]) forecourtBoxes.push([s * x, poleZ, 2.71, 2.24, 4.21])
}

// The illustrated road is set back from the tracks. Only this layout needs
// extra links to the kerb. In the local edition the stop abuts a service lane.
export function stationApron(b: Batch) {
  for (const s of [-1, 1]) {
    const x = s * 38.2
    b.ground(x, laneY, 40.908, 5.98, 22.696, road, 6.63)
    for (const edge of [-1, 1]) b.ground(x + 2.79 * edge, 0.148, 40.39, 0.104, 21.47, white)
    for (let i = -2; i <= 2; i++) b.ground(x, 0.15, 49.4 + i * 0.642, 5.234, 0.341, white)
    b.ground(s * 23.313, 0.146, 39.127, 0.241, 18.927, steel)
    b.ground(s * 10.5, 0.146, 39.127, 0.241, 18.927, steel)
  }
  for (const z of [31.54, 40.15, 46.71]) b.ground(0, 0.145, z, 69.92, 0.209, steel)
  for (const x of [-3.681, 3.681]) {
    b.ground(x, 0.149, 39.139, 0.416, 18.964, '#be9963')
    for (const d of [-1, 0, 1]) b.ground(x + d * 0.124, 0.154, 39.139, 0.052, 18.941, '#e1b57e')
  }
}

function shadeTree(b: Batch, x: number, z: number) {
  b.ao(x, z, 4.55, 4.27, 0.168)
  b.box(x, 0.379, z, 2.66, 0.457, 2.188, '#88837a')
  b.box(x, 0.589, z, 2.769, 0.099, 2.273, '#ccc1ab')
  b.box(x, 0.671, z, 2.431, 0.126, 1.974, '#4d6441')
  b.pole(x, 1.72, z, 0.213, 2.272, '#75644f')
  b.pole(x, 1.106, z, 0.219, 0.901, '#e4e0d9')
  for (let i = 0; i < 16; i++) {
    const a = 2.399 * i
    const u = x + Math.cos(a) * 1.039,
      v = z + Math.sin(a) * 0.75
    b.sphere(u, 0.796, v, 0.581, 0.343, 0.518, i % 4 ? '#6a8145' : '#863d30')
    b.panel(u, 0.885, v, 0.924, 0.598, leaves, a, -0.959, i % 4 ? '#839650' : '#ba6341')
  }
  for (let i = 0; i < 7; i++) {
    const a = 2.399 * i + x,
      radial = i === 0 ? 0 : 0.922
    const u = x + Math.cos(a) * radial,
      v = z + Math.sin(a) * radial,
      h = i === 0 ? 4.386 : 3.619 + 0.347 * Math.cos(a * 3)
    rail(b, [x, 2.401, z], [u, h, v], 0.091, '#645446')
    const tint = i % 2 ? '#647b43' : '#4c693a'
    b.sphere(u, h, v, 1.22, 1.14, 1.25, tint)
    for (let j = 0; j < 12; j++) {
      const t = 2.399 * j
      b.panel(
        u + Math.cos(t) * 0.68,
        h + Math.sin(t * 4) * 0.443,
        v + Math.sin(t) * 0.68,
        1.468,
        1.137,
        leaves,
        t,
        0.41 * Math.sin(4 * t),
        j % 3 ? tint : '#779651',
      )
    }
  }
}

function shelter(b: Batch, x: number, bus: boolean) {
  const z = poleZ
  b.ao(x, z, 10.01, 2.26, 0.163)
  b.box(x, 3.031, z + 0.595, 8.236, 0.162, 2.761, blue, -0.029)
  b.box(x, 3.156, z + 0.531, 8.31, 0.081, 2.92, steel, -0.029)
  b.box(x, 2.863, z + 1.953, 8.237, 0.41, 0.129, blue)
  b.box(x, 2.863, z - 0.801, 8.237, 0.41, 0.129, blue)
  const text = sign(bus ? '公交候车   BUS' : '出租候车   TAXI', blue, white, 7.891)
  for (const s of [-1, 1]) {
    b.panel(x, 2.863, z + (s === 1 ? 2.024 : -0.875), 3.014, 0.379, text, s === 1 ? 0 : Math.PI)
    b.box(x + 2.14 * s, 2.93, z + 0.79, 2.55, 0.035, 0.192, light)
  }
  for (let j = -1; j <= 1; j++) {
    const u = x + j * 3.753
    b.box(u, 1.552, z, 0.144, 2.81, 0.16, frame)
    b.box(u, 0.321, z, 0.242, 0.343, 0.242, steel)
    rail(b, [u, 2.124, z], [u, 2.952, z + 1.34], 0.111, steel)
    b.box(u, 2.918, z + 0.588, 0.111, 0.097, 2.676, steel)
  }
  b.box(x, 1.385, z, 7.51, 2.07, 0.065, glass[1])
  for (const y of [0.35, 1.14, 2.421]) b.box(x, y, z, 7.576, 0.057, 0.086, steel)
  for (let j = -4; j <= 4; j++) {
    if (j === 0) continue
    const u = x + j * 0.79
    b.box(u, 0.617, z + 0.439, 0.704, 0.112, 0.538, j % 3 ? blue : yellow)
    b.box(u, 0.894, z + 0.18, 0.704, 0.49, 0.087, j % 3 ? blue : yellow, 0.088)
    b.box(u, 0.376, z + 0.419, 0.103, 0.493, 0.285, steel)
  }
  b.box(x, 0.582, z + 0.419, 7.036, 0.096, 0.091, frame)
}

function taxi(b: Batch) {
  const x = taxiX,
    z = laneZ
  const cab = makeCar(2).root
  cab.rotation.y = -Math.PI / 2
  cab.position.set(x, laneY, z)
  cab.applyMatrix4(b.parent)
  b.group.add(cab)
  b.box(x - 0.061, 1.673, z, 0.671, 0.134, 0.288, blue)
  b.box(x - 0.061, 1.799, z, 0.621, 0.167, 0.245, white)
  b.panel(x - 0.061, 1.801, z + 0.125, 0.598, 0.156, sign('出租  TAXI', yellow, blue, 3.86))
  for (const s of [-1, 1]) {
    b.box(x - 0.056, 0.706, z + s * 0.844, 1.652, 0.125, 0.018, blue)
    b.box(x - 0.056, 0.784, z + s * 0.844, 1.652, 0.029, 0.018, yellow)
    b.box(x - 0.06, 1.805, z + s * 0.116, 0.624, 0.166, 0.013, yellow)
  }
}

function bus(b: Batch) {
  const x = busX,
    z = laneZ
  const green = '#267f79',
    pale = '#65b897'
  b.ao(x, z, 11.63, 3.92, 0.154)
  b.box(x, 1.142, z, 8.928, 1.312, 2.385, white)
  b.box(x, 2.289, z, 8.934, 1.447, 2.39, rubber)
  b.box(x, 3.065, z, 8.995, 0.171, 2.419, white)
  b.box(x - 0.896, 3.209, z, 3.614, 0.189, 1.635, '#b7bdb7')
  for (const s of [-1, 1]) {
    const v = z + 1.211 * s
    // Mirror arms arch out from the A pillars, separate from the windscreen.
    rail(b, [x + 4.37, 2.791, v], [x + 4.599, 2.751, v + s * 0.194], 0.043, rubber)
    b.box(x + 4.608, 2.582, v + s * 0.197, 0.113, 0.367, 0.212, rubber)
    b.box(x + 4.541, 2.582, v + s * 0.197, 0.014, 0.326, 0.176, steel)
    b.box(x, 1.542, v, 8.899, 0.067, 0.044, green)
    for (const j of [-3, -2, 0, 2, 3])
      b.box(x + j * 1.188, 0.993, v + s * 0.031, 0.111, 0.039, 0.02, yellow)
    b.box(x, 0.62, v, 8.943, 0.241, 0.043, green)
    b.box(x, 0.828, v, 8.943, 0.149, 0.043, pale)
    for (let j = -3; j <= 3; j++) {
      const u = x + j * 1.247
      b.box(u, 2.241, v, 1.184, 1.145, 0.041, glass[(j + 4) % 4])
      b.box(u, 2.502, v + 0.03 * s, 1.186, 0.034, 0.031, rubber)
    }
    if (s > 0) {
      for (const u of [x + 3.533, x - 1.014]) {
        b.box(u, 1.649, v + 0.04, 1.212, 2.213, 0.07, frame)
        for (const d of [-1, 1]) b.box(u + d * 0.289, 1.68, v + 0.09, 0.512, 2.066, 0.034, glass[3])
      }
      b.panel(x + 1.063, 1.22, v + 0.034, 2.49, 0.427, sign('常 山 公 交', white, green, 5.76))
    }
    for (const d of [-1, 1]) {
      const u = x + d * 2.7
      b.pole(u, 0.664, v, 1.04, 0.131, rubber, Math.PI / 2)
      b.pole(u, 0.632, v + s * 0.048, 0.943, 0.144, '#333332', Math.PI / 2)
      b.pole(u, 0.632, v + s * 0.129, 0.551, 0.062, steel, Math.PI / 2)
      b.pole(u, 0.632, v + s * 0.177, 0.261, 0.052, frame, Math.PI / 2)
      for (let j = 0; j < 8; j++)
        b.pole(
          u + 0.194 * Math.cos((j * Math.PI) / 4),
          0.632 + 0.194 * Math.sin((j * Math.PI) / 4),
          v + s * 0.164,
          0.066,
          0.026,
          rubber,
          Math.PI / 2,
        )
    }
    const u = x + 4.493 * s
    b.box(u, 2.083, z, 0.127, 1.293, 2.243, glass[0])
    b.box(u, 0.657, z, 0.079, 0.29, 2.358, green)
    b.box(u + s * 0.036, 1.392, z, 0.087, 0.172, 2.26, rubber)
    b.box(u + s * 0.048, 1.235, z, 0.072, 0.059, 2.11, green)
    b.box(u + s * 0.096, 0.711, z, 0.083, 0.132, 0.485, yellow)
    for (let j = 0; j < 4; j++)
      b.box(u + s * 0.036, 0.927 + j * 0.062, z, 0.064, 0.039, 0.801 + 0.057 * j, frame)
    for (const w of [-1, 1]) {
      b.box(u + s * 0.041, 0.944, z + w * 0.83, 0.069, 0.331, 0.604, rubber)
      b.box(u + s * 0.094, 0.974, z + w * 1.041, 0.038, 0.116, 0.051, yellow)
      b.box(u + s * 0.074, 1.722, z + w * 0.712, 0.022, 0.827, 0.031, rubber, -0.342)
      b.box(u + s * 0.075, 1.481, z + w * 0.481, 0.022, 0.039, 0.773, rubber, 0.235)
    }
    for (const n of [-1, 1])
      b.box(u + s * 0.087, 0.941, z + n * 0.783, 0.028, 0.211, 0.403, s === 1 ? light : '#b23936')
    b.panel(
      u + s * 0.069,
      2.85,
      z,
      1.76,
      0.241,
      sign('火车站   ·   城区', rubber, '#ffc35a', 7.21),
      (s * Math.PI) / 2,
    )
  }
}

export function dropoff(b: Batch) {
  b.ground(0, 0.139, 22.669, 95.962, 2.387, tile, 8.1)
  b.ground(0, laneY, laneZ, 82.38, 6.185, road, 7.21)
  for (const s of [-1, 1]) {
    shelter(b, 19.81 * s, s < 0)
    for (const x of [11.77, 27.8]) shadeTree(b, x * s, poleZ)
    for (const x of [10.273, 29.12, 38.725]) b.ground(x * s, 0.147, 18.806, 0.163, 8.81, steel)
    b.ground(s * 22.54, 0.147, 23.49, 36.843, 0.158, yellow)
    b.ground(s * 19.67, 0.15, 27.97, 19.884, 0.116, yellow)
    for (const d of [-1, 1]) b.ground(s * 19.67 + d * 9.89, 0.15, 26.189, 0.12, 3.681, yellow)
    for (let j = 0; j < 10; j++) {
      const x = s * (5.584 + 3.551 * j)
      b.ground(x, 0.15, 24.393, 1.92, 0.118, white)
      b.box(x, 0.361, 23.183, 0.168, 0.434, 0.168, frame)
      b.box(x, 0.527, 23.183, 0.178, 0.049, 0.178, yellow)
    }
  }
  for (let j = -5; j <= 5; j++) b.ground(j * 0.779, 0.151, laneZ, 0.432, 5.948, white)
  bus(b)
  taxi(b)
}
