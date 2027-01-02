import * as T from 'three'
import type { Batch } from '../world/batch'
import { light, rng, sign } from '../world/materials'
import { rail } from './landmarkShapes'
import { finish } from './plazaSurfaces'
import { suiteY, lobbyY as floor } from './plazaFloor'
import { guestSuite } from './plazaSuite'
const gold = '#bd9454',
  ebony = '#402f25',
  tea = '#935326',
  stone = '#ded1b8',
  tau = 2 * Math.PI
const crystalGlass = new T.MeshStandardMaterial({
  color: '#d1d895',
  emissive: '#9f9c4a',
  emissiveIntensity: 0.79,
  roughness: 0.29,
  metalness: 0.25,
})
const honey = new T.MeshStandardMaterial({
  color: '#f9edb5',
  emissive: '#f6e6a7',
  emissiveIntensity: 0.93,
  roughness: 0.4,
})
function crystal(b: Batch) {
  const maple = finish('ash')
  // The bracketed column heads and the coffered side bays surround a
  // recessed bank of pendants, each suspended at a slightly different drop.
  for (const d of [-1, 1]) {
    const x = d * 4.79
    b.box(x, 2.23, 5.49, 0.55, 3.99, 0.55, maple)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) b.box(x + s * 0.26, 2.25, 5.49 + t * 0.26, 0.059, 4, 0.058, ebony)
    b.box(x, 0.35, 5.49, 0.64, 0.25, 0.64, stone)
    b.ao(x, 5.49, 1.42, 1.42, 0.253)
    for (let i = 0; i < 3; i++) {
      b.box(x, 3.69 + i * 0.14, 5.49, 0.63 + i * 0.26, 0.14, 0.63 + i * 0.26, i % 2 ? tea : ebony)
      for (const s of [-1, 1])
        b.box(x + s * (0.38 + i * 0.11), 3.78 + i * 0.14, 5.49, 0.14, 0.18, 0.38, gold)
    }
    for (let j = -2; j <= 2; j++) b.box(x + j * 1.09, 4.159, 4.35, 0.101, 0.169, 8.22, maple)
    for (let j = 0; j < 7; j++) {
      b.box(x, 4.166, 0.67 + j * 1.26, 4.64, 0.178, 0.097, maple)
      for (let k = -2; k <= 2; k++) {
        b.pole(x + 1.08 * k, 4.048, 0.67 + j * 1.26, 0.095, 0.137, ebony)
        if (k !== 0) b.pole(x + 1.08 * k, 3.968, 0.67 + j * 1.26, 0.07, 0.034, honey)
      }
    }
  }
  b.box(0, 4.341, 5.23, 4.55, 0.115, 6.28, ebony)
  b.box(0, 4.256, 5.23, 4.23, 0.13, 6.03, gold)
  b.box(0, 4.163, 5.23, 4.02, 0.085, 5.93, ebony)
  for (let j = 0; j < 23; j++) {
    const a = j * 2.4,
      r = Math.sqrt(j) * 0.353,
      x = Math.sin(a) * r,
      z = 5.35 + 1.34 * r * Math.cos(a),
      y = 3.36 + j * 0.019 + 0.118 * Math.sin(j)
    b.pole(x, (y + 4.18) / 2, z, 0.028, 4.18 - y, gold)
    b.pole(x, y, z, 0.515, 0.026, gold)
    b.pole(x, y - 0.042, z, 0.432, 0.038, crystalGlass)
    b.sphere(x, y - 0.069, z, 0.385, 0.12, 0.385, crystalGlass)
    for (let s = 0; s < 12; s++) {
      const p = (tau * s) / 12,
        h = 4.106 - y - 0.027 * Math.cos(p * 2 + 0.7 * j)
      const a = x + 0.235 * Math.cos(p),
        v = z + 0.235 * Math.sin(p)
      b.pole(a, y + h * 0.5, v, 0.054, h, s % 5 ? crystalGlass : honey)
      for (let k = 0; k < 5; k++)
        b.sphere(a, y + (k * h) / 5 - 0.031, v, 0.064, 0.087, 0.064, k % 3 === 0 ? honey : crystalGlass)
      b.pole(a, y - 0.104, v, 0.012, 0.199, gold)
      b.sphere(a, y - 0.205, v, 0.065, 0.104, 0.063, honey)
    }
  }
  for (const d of [-1, 0, 1]) {
    const x = d * 3.25
    for (let j = 0; j <= 2; j++) {
      b.box(x, 3.75 + 0.159 * j, 1.79, (d ? 0.74 : 2.28) + j * 0.132, 0.132, 0.77 + j * 0.096, honey)
      b.box(x, 3.821 + 0.159 * j, 1.79, (d ? 0.81 : 2.35) + j * 0.132, 0.028, 0.83 + j * 0.096, gold)
    }
  }
}
function flowers(b: Batch, x: number, z: number) {
  const rand = rng(952)
  b.pole(x, 0.381, z, 1.25, 0.282, ebony)
  b.pole(x, 0.522, z, 1.73, 0.079, '#211e21')
  b.pole(x, 0.582, z, 0.77, 0.083, gold)
  b.sphere(x, 0.777, z, 0.496, 0.467, 0.496, '#f2e5d7')
  b.pole(x, 0.961, z, 0.29, 0.092, stone)
  b.ao(x, z, 2.87, 2.87, 0.257)
  for (let i = 0; i < 83; i++) {
    const a = i * 2.4,
      y = 1.12 + rand() * 0.87,
      k = 0.14 + 0.52 * rand(),
      u = x + Math.cos(a) * k,
      v = z + Math.sin(a) * k
    rail(b, [x, 0.95, z], [u, y, v], 0.01, '#275039')
    b.sphere((x + u) / 2, y - 0.19, (v + z) / 2, 0.115, 0.235, 0.089, i % 2 ? '#325923' : '#174d3c')
    b.sphere(u, y, v, 0.063, 0.069, 0.068, '#de9c22')
    const color = ['#bc182e', '#8f0c35', '#bf3322', '#efb854', '#95222d'][i % 5]
    for (let j = 0; j < 6; j++) {
      const d = (j * tau) / 6
      b.sphere(
        u + 0.036 * Math.cos(d),
        y + 0.012 * Math.sin(2 * d + i),
        v + 0.036 * Math.sin(d),
        0.067,
        0.063,
        0.062,
        color,
      )
    }
  }
}
function lift(b: Batch, at: number) {
  const brass = finish('brass'),
    marble = finish('marble')
  b.box(6, at + 1.22, -4.56, 2.21, 2.45, 0.116, brass)
  b.ground(6, at + 0.006, -3.28, 2.1, 2.51, marble)
  b.box(6, at + 2.396, -3.28, 2.15, 0.081, 2.52, ebony)
  b.box(6, at + 2.345, -3.26, 1.68, 0.062, 1.834, honey)
  b.box(6, at + 1, -4.397, 1.93, 0.068, 0.075, gold)
  for (const s of [-1, 1]) {
    b.box(6 + s * 1.05, at + 1.22, -3.29, 0.118, 2.44, 2.57, brass)
    b.box(6 + s * 0.812, at + 1.19, -2.07, 0.498, 2.4, 0.193, brass)
    b.box(6 + s * 0.627, at + 1.133, -1.95, 0.093, 2.266, 0.051, ebony)
    b.box(6 + s * 0.944, at + 1, -3.36, 0.055, 0.066, 2.13, gold)
  }
  b.box(6, at + 2.298, -2.06, 2.17, 0.325, 0.22, ebony)
  b.panel(6, at + 2.29, -1.94, 0.594, 0.202, sign(at > 1 ? '18  ↓' : '1  ↑', '#211c1b', '#f5ce75', 2.9))
  b.box(6, at + 1.38, -4.485, 0.407, 0.787, 0.041, ebony)
  b.panel(6, at + 1.469, -4.452, 0.344, 0.465, sign(at > 1 ? '1F' : '18F', '#372b20', '#ffdc86', 1))
  b.pole(6, at + 1.125, -4.449, 0.082, 0.033, honey, Math.PI / 2)
}
export function plazaHotel(b: Batch) {
  const maple = finish('ash'),
    marble = finish('marble')
  b.ground(0, floor, 3.27, 15.79, 10.61, marble, 2.35)
  b.ground(0, floor + 0.002, 9.89, 11.36, 3.07, marble, 2.35)
  b.box(0, 4.376, 4.52, 15.89, 0.127, 12.9, stone)
  for (let j = -4; j <= 4; j++)
    for (let i = 0; i < 5; i++) {
      const x = j * 1.56,
        z = 1.34 + i * 1.54
      b.ground(x, 0.239, z, 1.42, 1.402, '#be9e72')
      b.ground(x, 0.241, z, 1.358, 1.348, marble)
      b.ground(x, 0.243, z, 1.175, 1.166, finish('brass'))
      b.ground(x, 0.245, z, 1.151, 1.141, '#d4ae7e')
      b.ground(x, 0.247, z, 1.082, 1.081, finish('ash'))
      b.ground(x, 0.248, z, 1.036, 1.036, '#ddbc8e')
    }
  for (const s of [-1, 1]) {
    b.box(s * 7.5, 2.23, 4.04, 0.214, 4.223, 8.66, marble)
    b.box(s * 6.75, 2.23, 8.285, 2.39, 4.274, 0.25, maple)
    b.box(s * 5.739, 2.24, 9.78, 0.223, 4.265, 3.36, maple)
    b.box(s * 7.178, 3.36, 4.03, 0.32, 1.64, 8.46, maple)
    b.box(s * 7.029, 3.437, 4.03, 0.156, 0.981, 8.22, '#423735')
    for (let i = 0; i <= 24; i++) {
      const z = 0.06 + i * 0.33
      b.box(s * 6.927, 3.437, z, 0.101, 1.083, i % 5 ? 0.109 : 0.258, maple)
      if (i % 5 === 1) b.box(s * 7.026, 3.505, z + 0.126, 0.23, 0.55, 0.032, gold)
    }
    b.box(s * 7.08, 2.525, 4.03, 0.471, 0.041, 8.22, honey)
    for (let j = 0; j < 7; j++) {
      b.box(s * 7.298, 1.295, 0.522 + j * 1.132, 0.089, 2.125, 0.062, gold)
      b.pole(s * 6.69, 4.278, 0.522 + j * 1.132, 0.094, 0.092, light)
    }
    b.box(s * 2.22, 4.215, 5.89, 0.093, 0.089, 11.11, light)
  }
  b.box(0, 2.275, 0.03, 9.27, 4.22, 0.204, maple)
  b.panel(0, 2.517, 0.145, 8.534, 3.177, finish('ink'))
  for (const d of [-1, 1]) {
    for (const x of [2.27, 4.29]) b.box(x * d, 2.543, 0.189, 0.054, 3.231, 0.084, honey)
    b.box(d * 4.537, 2.234, 0.18, 0.283, 4.176, 0.574, maple)
  }
  b.box(0, 0.78, 2.014, 8.49, 1.042, 0.654, maple)
  b.box(0, 1.316, 2.01, 8.61, 0.071, 0.766, marble)
  b.box(0, 0.31, 2.36, 8.55, 0.116, 0.135, '#73573c')
  for (let j = -7; j <= 7; j++) {
    b.box(j * 0.547, 0.786, 2.352, 0.48, 0.719, 0.062, finish('brass'))
    b.box(j * 0.547, 0.786, 2.394, 0.445, 0.683, 0.026, marble)
  }
  for (const x of [-3.37, -1.15, 1.15, 3.37]) {
    b.box(x, 1.454, 1.99, 0.21, 0.227, 0.067, ebony)
    b.box(x, 1.603, 1.98, 0.411, 0.268, 0.052, '#302a27')
    b.panel(x + 0.263, 1.448, 2.19, 0.29, 0.145, sign('前台', ebony, '#f7d69c', 2))
  }
  b.ao(0, 2.272, 13.77, 1.15, 0.256)
  b.box(-5.912, 2.15, 0.33, 2.62, 4.14, 0.324, maple)
  b.panel(-5.899, 2.267, 0.501, 2.42, 0.42, sign('慢城伴手礼', stone, ebony, 5.65))
  for (let j = 0; j < 4; j++) {
    b.box(-5.886, 0.54 + j * 0.39, 0.633, 2.51, 0.043, 0.37, ebony)
    for (let i = 0; i < 9; i++)
      b.box(
        -6.952 + 0.262 * i,
        0.716 + j * 0.39,
        0.625,
        0.214,
        0.297,
        0.191,
        [tea, '#ae5235', '#7b825a', '#9d3a25'][i % 4],
      )
  }
  for (const z of [1.525, 2.55, 4.7]) {
    b.box(-6.19, 0.529, z, 1.081, 0.422, 0.92, '#815944')
    b.box(-6.62, 0.864, z, 0.197, 1.037, 0.98, '#5b4434')
    b.ao(-6.24, z, 1.864, 1.658, 0.26)
  }
  b.box(6, 3.399, -2.17, 3.01, 2.05, 0.29, marble)
  for (const s of [-1, 1]) b.box(6 + 1.222 * s, 1.38, -2.113, 0.421, 2.461, 0.24, marble)
  b.box(4.5, 2.21, -1, 0.235, 4.312, 2.138, marble)
  b.box(7.469, 2.21, -1, 0.235, 4.312, 2.138, marble)
  b.panel(5.995, 2.996, -1.969, 2.112, 0.373, sign('客梯　↑ 18F', ebony, '#ffdc93', 5.62))
  b.box(5.995, 2.953, 2.591, 2.36, 0.439, 0.118, ebony)
  b.panel(5.995, 2.953, 2.664, 2.285, 0.377, sign('客梯　↑　LIFT', ebony, '#ffdc93', 6.1))
  for (const x of [5.09, 6.9]) b.pole(x, 3.676, 2.591, 0.025, 1.24, gold)
  crystal(b)
  flowers(b, 0, 5.66)
  lift(b, floor)
  lift(b, suiteY)
  guestSuite(b)
}
