import * as T from 'three'
import { rng } from '../world/materials'
import type { Batch } from '../world/batch'
import { rail } from './landmarkShapes'

const parcel = new T.SphereGeometry(0.5, 24, 14, 0, Math.PI)
const pan = new T.CylinderGeometry(0.5, 0.5, 1, 40)
const spiral = new T.TorusGeometry(0.5, 0.018, 6, 31, 5.86)
const crease = new T.TorusGeometry(0.38, 0.102, 7, 13, 3.95)
const soup = new T.MeshStandardMaterial({ color: '#ebd396', roughness: 0.11 })
const food = new T.IcosahedronGeometry(0.5, 2)
const toast = ['#bf6622', '#f1ad43', '#bf7833', '#914514', '#f2c472']

export function bun(b: Batch, x: number, y: number, z: number, r: () => number, k = 1) {
  b.add(food, x, y, z, 0.103 * k, 0.069 * k, 0.104 * k, '#f4ad46')
  for (let i = 0; i < 53; i++) {
    const a = i * 2.4,
      d = 0.045 * Math.sqrt(r()),
      small = i % 3 !== 1,
      u = small ? d * 0.38 : d,
      v = Math.sqrt(1 - (u / 0.052) ** 2)
    b.add(
      food,
      x + k * Math.cos(a) * u,
      y + 0.0343 * v * k,
      z + k * Math.sin(a) * u,
      (small ? 0.003 : 0.012) * k,
      0.0025 * k,
      (small ? 0.006 : 0.009) * k,
      small ? '#342622' : toast[i % 5],
      0,
      r() * 3,
      r() * 0.2,
    )
  }
}
export function wonton(b: Batch, x: number, y: number, z: number, a: number) {
  b.add(food, x, y, z, 0.029, 0.021, 0.024, '#e9c9b3')
  b.add(crease, x, y + 0.002, z, 0.046, 0.027, 0.048, '#ffefd3', 1.38, a, 0.32)
  for (const s of [-1, 1])
    b.add(
      food,
      x + 0.012 * s * Math.cos(a),
      y + 0.009,
      z - 0.012 * s * Math.sin(a),
      0.018,
      0.003,
      0.028,
      '#ffefd4',
      0.47,
      a,
      0.82 * s,
    )
}
export function griddleCake(b: Batch, x: number, y: number, z: number, r: () => number) {
  b.add(food, x, y, z, 0.141, 0.034, 0.147, '#e9ab50')
  for (let i = 0; i < 134; i++) {
    const d = 0.065 * Math.sqrt(r()),
      a = 2.4 * i
    b.add(
      food,
      x + Math.sin(a) * d,
      y + 0.0166 * Math.sqrt(1 - (d / 0.072) ** 2),
      z + Math.cos(a) * d,
      0.005 + 0.015 * r(),
      0.003,
      0.004 + 0.014 * r(),
      i % 12 === 0 ? '#a2a047' : toast[i % 5],
      0,
      a,
    )
  }
}
export function streetDish(b: Batch, name: string) {
  const r = rng(131)
  if (name === '清汤馄饨' || name === '常山贡面') {
    const noodle = name === '常山贡面'
    b.add(pan, 0, 0.065, 0, 0.193, 0.023, 0.193, soup)
    for (let i = 0; i < (noodle ? 62 : 9); i++) {
      const a = 2.4 * i,
        d = noodle ? r() * 0.031 : Math.sqrt(i) * 0.026,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d
      if (noodle)
        b.add(
          spiral,
          x,
          0.078 + 0.008 * r(),
          z,
          0.072 + r() * 0.05,
          0.067 + r() * 0.059,
          0.109,
          '#fce1a1',
          1.47 + r() * 0.18,
          a,
        )
      else wonton(b, x, 0.074, z, a)
    }
    for (let i = 0; i < 69; i++) {
      const a = 2.4 * i,
        d = 0.086 * Math.sqrt(r()),
        x = Math.sin(a) * d,
        z = Math.cos(a) * d
      b.box(
        x,
        (noodle ? 0.084 : 0.078) + r() * 0.004,
        z,
        0.005,
        0.004,
        0.009,
        noodle && i % 3 === 0 ? '#a03b16' : i % 2 ? '#90ac3e' : '#378128',
        r(),
        a,
      )
    }
    if (!noodle) {
      rail(b, [0.012, 0.092, 0.028], [0.144, 0.129, 0.048], 0.012, '#fff6e5')
      b.sphere(0.006, 0.09, 0.026, 0.077, 0.014, 0.043, '#fff6e5')
      wonton(b, 0.008, 0.103, 0.028, 0.5)
    }
  } else if (name === '酱肉烤饼') {
    for (let i = 0; i < 6; i++)
      bun(
        b,
        Math.cos(i * 1.257) * 0.079 * (i === 5 ? 0 : 1),
        i === 5 ? 0.064 : 0.052,
        Math.sin(i * 1.257) * 0.079 * (i === 5 ? 0 : 1),
        r,
        0.87,
      )
  } else if (name === '麦香肉饼') {
    for (let i = 0; i < 3; i++) griddleCake(b, (i - 1) * 0.043, 0.043 + i * 0.024, i * 0.023 - 0.026, r)
  } else if (name === '菜粿') {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257,
        x = 0.073 * Math.sin(a),
        z = 0.073 * Math.cos(a)
      b.add(parcel, x, 0.044, z, 0.097, 0.046, 0.096, '#efe3be')
      b.add(food, x, 0.044, z, 0.097, 0.046, 0.009, '#efe3be')
      for (let j = 0; j < 17; j++)
        b.sphere(
          x + 0.0055 * (j - 8),
          0.045 + 0.022 * Math.sqrt(1 - ((j - 8) / 9) ** 2),
          z + 0.003 * Math.cos(j * 3),
          0.004,
          0.006,
          0.012,
          '#fdf0d4',
        )
      for (let j = 0; j < 21; j++)
        b.sphere(
          x + 0.05 * r() - 0.025,
          0.063 - r() * 0.004,
          z + 0.026 * r(),
          0.008,
          0.002,
          0.006,
          j % 4 ? '#afad6c' : '#899159',
        )
    }
  } else if (name === '油炸粿夹饼' || name === '加料臭豆腐夹饼') {
    const extra = name === '加料臭豆腐夹饼'
    if (extra)
      for (let j = 0; j < 3; j++)
        b.box(
          -0.049 + j * 0.046,
          0.107,
          0.043,
          0.043,
          0.036,
          0.101,
          '#e09442',
          0.13,
          0.19 * j - 0.23,
          0.036,
        )
    b.add(food, 0, 0.04, 0, 0.194, 0.048, 0.187, '#e9b76e')
    for (let j = 0; j < 3; j++)
      b.box(-0.048 + 0.049 * j, 0.075, 0.008, 0.048, 0.044, 0.095, '#b36519', 0.01, j * 0.14, 0.02)
    for (let i = 0; i < 193; i++) {
      const a = 2.4 * i,
        d = 0.085 * Math.sqrt(r())
      b.add(
        food,
        Math.sin(a) * d,
        0.091 + 0.019 * r(),
        Math.cos(a) * d,
        0.017,
        0.02,
        0.028,
        i % 4 ? '#cf8121' : '#f1ae41',
        r(),
        a,
      )
    }
    for (let i = 0; i < (extra ? 197 : 85); i++) {
      const x = 0.122 * r() - 0.061,
        z = extra ? 0.034 + 0.054 * r() : 0.05 + 0.024 * r()
      b.add(
        food,
        x,
        (extra ? 0.124 : 0.112) + 0.008 * r(),
        z,
        0.012,
        0.009,
        0.012,
        i % 6 ? '#bf2d0a' : '#f9c867',
        r(),
        r(),
      )
    }
    b.add(food, 0, 0.144, -0.036, 0.194, 0.057, 0.187, '#f2c481', -0.32)
    for (let i = 0; i < 118; i++) {
      const a = i * 2.4,
        d = Math.sqrt(r()) * 0.089,
        x = Math.sin(a) * d,
        z = Math.cos(a) * d,
        h = 0.028 * Math.sqrt(1 - (d / 0.096) ** 2)
      b.add(
        food,
        x,
        0.144 + h * 0.95 + z * 0.315,
        z * 0.95 - 0.036 - h * 0.315,
        0.007,
        0.003,
        0.012,
        i % 3 === 1 ? '#ffde95' : toast[i % 5],
        -0.32,
        r(),
      )
    }
  } else return false
  return true
}
