import * as T from 'three'
import { Batch, block } from '../world/batch'
import { rng, light, grass, parkTile, tile, leaves } from '../world/materials'
import { local } from './network'
import type { Pose } from '../save/game'
import { tree } from './landmarkGreen'
import { surface, rail } from './landmarkShapes'
import {
  hillRise,
  stepsUp,
  stairFoot,
  stairHead,
  riser,
  stride,
  landing,
  terraceRise,
} from './hillProfile'

export function towerPark(town: T.Group, p: Pose) {
  const group = new T.Group(),
    b = new Batch(group),
    r = rng(18245)
  const position = (u: number, v: number, height: number) => {
    const q = local(p.x, p.z, p.a, u, v)
    b.place(q.x, height, q.z, q.a)
    return q
  }
  position(0, 0, 0)
  // Two long runs of grey granite either side of a planted divider.
  const m = grass.clone()
  m.side = T.DoubleSide
  const hill = surface('tashan-slopes', 100, 124, (a, t) => {
    const u = a * 100 - 50,
      v = t * 90 - 47
    return [u, 0.088 + hillRise(u, v), v]
  })
  const uv = hill.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 13)
  b.add(hill, 0, 0, 0, 1, 1, 1, m)
  const rock = '#a79f90',
    stone = '#887f72',
    grey = '#a09e99'
  b.ground(0, 0.125, 51.8, 26, 21.9, parkTile, 6)
  b.ground(0, 0.126, 63, 8, 8, tile, 5.8)
  for (const s of [-1, 1]) {
    const x = s * 4.46
    for (let i = 0; i < 32; i++) {
      const z = stairFoot - i * stride - (i >= 16 ? landing : 0)
      const top = 0.12 + (i + 1) * riser
      b.box(x, top - 0.158, z - stride / 2, 4.22, 0.316, stride + 0.001, i % 4 === 0 ? grey : '#908e86')
      b.box(x, top - 0.028, z - 0.019, 4.24, 0.056, 0.061, '#c0bcb1')
      b.box(x, top + 0.003, z - 0.107, 4.2, 0.007, 0.016, '#676459')
      for (const a of [-1, 1])
        b.box(x + a * 1.096, top + 0.002, z - stride * 0.55, 0.012, 0.006, stride * 0.84, stone)
      if (i === 15) b.box(x, top - 0.126, z - stride - landing / 2, 4.24, 0.252, landing + 0.02, grey)
    }
    for (const u of [2.24, 6.68]) {
      for (const [start, len] of [
        [stairFoot, 16 * stride],
        [stairFoot - 16 * stride, landing],
        [stairFoot - 16 * stride - landing, 16 * stride],
      ]) {
        rail(
          b,
          [s * u, stepsUp(start) + 0.22, start],
          [s * u, stepsUp(start - len) + 0.22, start - len],
          0.24,
          rock,
          0.227,
        )
        if (u > 5) {
          rail(
            b,
            [s * u, stepsUp(start) + 1.022, start],
            [s * u, stepsUp(start - len) + 1.022, start - len],
            0.068,
            '#656056',
          )
          for (let j = 0; j <= Math.ceil(len / 2); j++) {
            const z = start - (len * j) / Math.ceil(len / 2)
            b.pole(s * u, stepsUp(z) + 0.647, z, 0.069, 0.799, '#686257')
          }
        }
      }
    }
    const outside = local(p.x, p.z, p.a, s * 6.68, (stairFoot + stairHead) * 0.5)
    block(outside.x, outside.z, 0.26, stairFoot - stairHead, 6.2, p.a)
    for (let j = 0; j < 4; j++) {
      const z = 24 + j * 5.25,
        y = stepsUp(z)
      b.box(s * 7.49, y + 0.457, z, 0.3, 0.821, 0.3, '#514638')
      b.box(s * 7.49, y + 0.855, z, 0.25, 0.268, 0.25, light)
      b.box(s * 7.49, y + 1.033, z, 0.424, 0.095, 0.424, '#493e35')
      const q = local(p.x, p.z, p.a, s * 7.49, z)
      block(q.x, q.z, 0.34, 0.34, 6.25, p.a)
    }
  }
  const length = stairFoot - stairHead
  const mid = local(p.x, p.z, p.a, 0, stairHead + length / 2)
  block(mid.x, mid.z, 4.68, length, 6, p.a)
  const bushes = rng(222)
  for (let i = 0; i < 39; i++) {
    const v = stairFoot - ((i + 0.5) * length) / 39,
      y = stepsUp(v)
    b.box(0, y + 0.137, v, 4.44, 0.486, 0.544, '#697538')
    for (let j = 0; j < 9; j++) {
      const u = (j - 4) * 0.483 + (bushes() - 0.5) * 0.14
      const wine = Math.sin(2.1 * u + v * 0.74) > 0.49
      const lime = !wine && Math.sin(v * 0.74 - u) > 0.27
      const tint = wine ? '#7b3339' : lime ? '#819136' : '#446633'
      const high = y + 0.394 + r() * 0.11
      b.sphere(u, high, v, 0.644, 0.408, 0.718, tint)
      for (let k = 0; k < 6; k++) {
        const a = k * 2.399 + u,
          rad = bushes() * 0.343
        const col = wine
          ? k % 3
            ? '#a44441'
            : '#813033'
          : lime
            ? k % 3
              ? '#a2af3d'
              : '#bac151'
            : k % 3
              ? '#5b813a'
              : '#6c973e'
        b.panel(
          u + rad * Math.sin(a),
          high + 0.18 + bushes() * 0.089,
          v + rad * Math.cos(a),
          0.476,
          0.45,
          leaves,
          a,
          -0.57 - bushes(),
          col,
        )
      }
    }
  }
  for (let i = 0; i < 6; i++) b.box((i - 2.5) * 0.76, 0.494, 40.91, 0.749, 0.823, 0.24, rock)
  b.box(0, 0.921, 40.935, 4.77, 0.09, 0.256, '#c2b6a0')
  // Paved summit, transverse walk to Huoran Pavilion and the art courtyard.
  const top = terraceRise + 0.12
  b.ground(0, top + 0.005, 0, 22, 27, parkTile, 6)
  b.ground(0, top + 0.006, 17.54, 14, 8.72, tile, 5)
  b.ground(-17, top + 0.004, -0.15, 17, 16, parkTile, 6)
  b.ground(19, top + 0.003, -6.22, 23, 26, tile, 6)
  b.ground(0, top + 0.007, 7.15, 50, 3.65, parkTile, 6)
  b.ground(-22, top + 0.008, 4.56, 4, 4.6, tile, 5)
  b.ground(20, top + 0.008, 0.2, 4.68, 11.65, parkTile, 5)
  for (const x of [-6.62, -2.23, 2.23, 6.62]) b.box(x, top + 0.008, 16.34, 0.107, 0.012, 10.62, stone)
  for (const side of [-1, 1])
    for (const z of [12.6, 18.1]) {
      const x = side * 8.97
      b.box(x, top + 0.237, z, 3.75, 0.473, 3.81, '#b2a18c')
      b.box(x, top + 0.482, z, 3.91, 0.078, 3.91, rock)
      b.box(x, top + 0.524, z, 3.57, 0.085, 3.57, '#445126')
      for (let i = 0; i < 36; i++)
        b.sphere(
          x + (r() - 0.5) * 2.94,
          top + 0.689,
          z + (r() - 0.5) * 2.94,
          0.9,
          0.55 + r() * 0.42,
          0.88,
          i % 6 === 0 ? '#b86258' : '#63803c',
        )
      const q = local(p.x, p.z, p.a, x, z)
      block(q.x, q.z, 3.87, 3.87, 6.4, p.a)
    }
  // The garden is lower and denser at the edge of each stair flight.
  const used: number[][] = []
  for (const s of [-1, 1]) {
    for (const [u, v, h] of [
      [9.96, 34.3, 8.43],
      [11.5, 23.9, 9.54],
      [18.24, 12.99, 7.39],
      [29.7, 1.37, 6.85],
      [28.9, -12, 6.69],
      [12.5, -16.2, 9.96],
    ]) {
      if (s > 0 && v < 0) continue
      const q = position(s * u, v, hillRise(s * u, v))
      tree(b, 0, 0, h, Math.floor(40 * u + 909 * s))
      used.push([s * u, v])
      block(q.x, q.z, 0.39, 0.39, h + terraceRise, p.a)
    }
    for (let j = 0; j < 86; j++) {
      const u = s * (8.42 + r() * 5.28),
        v = 22.5 + r() * 19
      position(u, v, hillRise(u, v))
      const col = j % 7 === 0 ? '#934c39' : j % 3 === 0 ? '#92a546' : '#537438'
      b.sphere(0, 0.338, 0, 1.39, 0.63 + r() * 0.59, 1.13, col)
      for (let k = 0; k < 4; k++)
        b.panel(
          Math.sin(k * 1.657) * 0.504,
          0.708,
          Math.cos(k * 1.657) * 0.483,
          1.071,
          0.781,
          leaves,
          k * 1.657,
          -0.89,
          col,
        )
    }
    for (let j = 0; j < 18; j++) {
      const u = s * (7.42 + j * 0.465),
        v = 39.48 + 0.714 * Math.sin(j)
      position(u, v, hillRise(u, v))
      b.sphere(0, 0.241, 0, 1.18, 0.643 + r() * 0.81, 0.864, j % 3 ? '#756e5d' : '#918a78')
    }
  }
  for (let i = 0; i < 260; i++) {
    const u = (r() - 0.5) * 96,
      v = r() * 88 - 45
    if ((Math.abs(u) < 12 && v > -15) || (v > -25 && v < 13 && Math.abs(u) < 33)) continue
    if (used.some(([x, z]) => Math.hypot(x - u, z - v) < 3.96)) continue
    const q = position(u, v, hillRise(u, v))
    tree(b, 0, 0, 5.91 + r() * 4.22, 32600 + i)
    used.push([u, v])
    block(q.x, q.z, 0.36, 0.36, 7, p.a)
  }
  b.finish()
  town.add(group)
}
