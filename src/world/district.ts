import * as T from 'three'
import { Batch, block } from './batch'
import { crossings, rows, shops, timeSeat } from './layout'
import { everyday } from './everyday'
import { riverside } from './river'
import { lane } from './lane'
import { street } from './facades'
import {
  glass,
  grass,
  leaves,
  light,
  parkTile,
  rand,
  road,
  sign,
  tile,
  wall,
  winLight,
} from './materials'
const steel = '#424d50',
  line = '#e2dccb',
  bark = '#584837'
function tree(b: Batch, x: number, z: number, s = 1, green = false) {
  const h = s * (3.5 + rand() * 1.7)
  block(x, z, 0.46, 0.46, h)
  b.pole(x, h * 0.5, z, 0.32 * s, h, bark)
  b.pole(x, 0.73, z, 0.335 * s, 1.19, '#dcd7c8')
  if (!green) {
    b.box(x, 0.131, z, 1.34, 0.026, 1.34, '#6c5f4d')
    for (const side of [-1, 1]) {
      b.box(x + side * 0.69, 0.16, z, 0.1, 0.09, 1.45, '#b1ac98')
      b.box(x, 0.16, z + side * 0.69, 1.46, 0.09, 0.1, '#b1ac98')
    }
  }
  b.ao(x, z, 5 * s, 4 * s, 0.172)
  const color = ['#617b36', '#778735', '#536d31', '#768e40', '#516938'][Math.floor(rand() * 5)]
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      dx = Math.sin(a) * s * 1.35,
      dz = Math.cos(a) * s * 1.35
    const y = h + s * (0.61 + rand() * 1.22 + (i === 6 ? 1.3 : 0))
    b.pole(x + dx * 0.54, h - 0.14, z + dz * 0.54, 0.13 * s, 2.48 * s, bark, dz * 0.48, -dx * 0.48)
    let w = s * (2.6 + rand() * 0.9)
    b.sphere(x + dx, y, z + dz, w * 0.285, w * 0.29, w * 0.28, color)
    for (let j = 0; j < 18; j++) {
      const ang = j * 2.4,
        u = Math.sin(ang) * w * 0.34,
        v = Math.cos(ang) * w * 0.34
      b.panel(
        x + dx + u,
        y + (rand() - 0.5) * w * 0.76,
        z + dz + v,
        w * 0.63,
        w * 0.58,
        leaves,
        ang,
        (rand() - 0.5) * 2.6,
        ['#819640', '#728535', '#647c32', '#86a03e', '#597333'][j % 5],
      )
    }
  }
}
function hedge(b: Batch, x: number, z: number, w: number, d: number, c: string) {
  b.box(x, 0.35, z, w, 0.41, d, c)
  for (let i = 0; i < w * d * 3; i++) {
    let px = x + (rand() - 0.5) * w,
      pz = z + (rand() - 0.5) * d
    b.box(px, 0.48, pz, 0.36, 0.24 + rand() * 0.16, 0.27, c)
    for (let r = 0; r < 5; r++)
      b.panel(
        px,
        0.58,
        pz,
        0.86,
        0.5,
        leaves,
        i + r * 2.4,
        r * 0.39,
        c === '#733f35' ? '#914130' : '#abc15d',
      )
    b.panel(px, 0.68, pz, 1, 0.52, leaves, i, (i % 3) - 0.8, c === '#733f35' ? '#a84c35' : '#88a737')
  }
  block(x, z, w, d, 0.72)
}
function lamp(b: Batch, x: number, z: number, park = false) {
  const h = park ? 5.7 : 7.8
  block(x, z, 0.21, 0.21, h)
  b.pole(x, h / 2, z, 0.115, h, steel)
  b.pole(x, 0.65, z, 0.24, 1.18, steel)
  if (park) {
    b.box(x, h, z, 1.15, 0.09, 0.11, steel)
    for (const s of [-1, 1]) {
      b.box(x + s * 0.42, h + 0.21, z, 0.44, 0.38, 0.16, steel, 0.3)
      b.box(x + s * 0.42, h + 0.19, z + 0.082, 0.37, 0.29, 0.03, light, 0.3)
    }
  } else {
    const s = z > 0 ? 1 : -1
    b.pole(x, h - 0.12, z - s * 0.85, 0.091, 1.98, steel, -s * 1.24)
    b.box(x, h + 0.19, z - s * 2, 0.42, 0.15, 1.09, steel)
    b.box(x, h + 0.1, z - s * 2, 0.34, 0.041, 0.97, light)
  }
}
function parkArea(b: Batch) {
  b.ground(-55, 0.129, 34, 87, 51, grass, 6)
  b.ground(-55, 0.139, 19, 27, 22, parkTile, 4)
  for (const x of [-64, -46]) {
    b.box(x, 0.176, 11.25, 7.15, 0.24, 2.08, '#cfbea9')
    hedge(b, x, 11.25, 6.76, 1.76, '#733f35')
  }
  for (const x of [-70, -40]) {
    b.ground(x, 0.146, 25, 2.3, 27, '#969c94')
    b.ground(x, 0.147, 25, 0.07, 27, '#d3c9a7')
  }
  b.ground(-55, 0.14, 19, 1.48, 23, '#b28e73')
  b.ground(-55, 0.141, 31, 3.8, 47, parkTile, 4)
  for (let z of [14, 29, 51]) b.ground(-55, 0.143, z, 87, 2.5, parkTile, 4)
  for (let x of [-89, -24]) b.ground(x, 0.144, 33, 2.7, 48, parkTile, 4)
  for (let x of [-78, -32]) {
    for (let z of [17, 26]) hedge(b, x, z, 12, 1.05, '#733f35')
    for (let z of [11, 22, 33, 47]) tree(b, x - 5 + rand() * 9, z, 0.88 + rand() * 0.23, true)
    for (let j = 0; j < 7; j++) tree(b, x + (rand() - 0.5) * 24, 43 + rand() * 5, 1.05, true)
    lamp(b, x, 30, true)
  }
  for (let x of [-67, -43]) {
    lamp(b, x, 14, true)
    lamp(b, x, 27, true)
  }
  for (let i = 0; i < 12; i++) {
    const x = -97 + i * 7.3
    if (x < -68 || x > -42) {
      for (let j = 0; j < 18; j++) {
        const h = 0.75 + 0.21 * Math.sin((Math.PI * (j % 6)) / 6)
        b.pole(x + j * 0.4, 0.14 + h / 2, 9, 0.032, h, '#294934')
        b.sphere(x + j * 0.4, 0.15 + h, 9, 0.065, 0.103, 0.065, '#305342')
      }
      for (let h of [0.32, 0.84]) b.box(x + 3.45, h, 9, 7.31, 0.05, 0.052, '#284e38')
      block(x + 3.45, 9, 7.3, 0.08, 1.04)
    }
  }
  for (let x of [timeSeat.x, -63, -47, -86, -23]) {
    let z = x === timeSeat.x ? timeSeat.z : 20
    for (let j = 0; j < 5; j++) b.box(x, 0.59, z + j * 0.11, 2, 0.064, 0.099, '#936341')
    for (let j = 0; j < 3; j++) b.box(x, 0.78 + j * 0.128, z + 0.52, 2, 0.106, 0.066, '#966545')
    for (let s of [-1, 1]) b.box(x + s * 0.75, 0.34, z + 0.32, 0.12, 0.5, 0.52, steel)
    b.ao(x, z + 0.23, 3, 1.6, 0.15)
    block(x, z + 0.23, 2, 0.63, 1)
  }
  // A pedestrian passage modelled separately from the carriageways.
  for (let x = -86; x <= -26; x += 7) tree(b, x, 57, 0.98, true)
  b.box(-55, 1.34, 60.8, 60, 2.65, 0.36, '#e0dfd2')
  block(-55, 60.8, 60, 0.4, 2.7)
  b.box(-55, 2.74, 60.8, 60.2, 0.19, 0.6, '#514f49')
  for (let x = -85; x <= -25; x += 5) b.box(x, 1.4, 60.74, 0.38, 2.82, 0.53, '#c4bca6')
  for (let x = -81; x < -26; x += 6) tree(b, x, 64, 1.02)
}
function pavement(b: Batch) {
  b.ground(0, -2.4, 0, 700, 700, grass, 8)
  b.ground(0, 0, -15, 310, 228, road, 5)
  let xs = [-155, ...crossings, 155],
    zs = [-134, ...rows, 100]
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const x = (xs[i] + xs[i - 1]) / 2,
        z = (zs[j] + zs[j - 1]) / 2,
        w = xs[i] - xs[i - 1] - 10,
        d = zs[j] - zs[j - 1] - 10
      b.box(x, 0.043, z, w, 0.13, d, '#8e897d')
      b.ground(x, 0.12, z, w, d, tile, 4)
    }
  for (let z of rows) {
    for (let x = -143; x < 145; x += 1.05) {
      if (crossings.some((t) => Math.abs(x - t) < 5.55)) continue
      for (let s of [-1, 1]) {
        b.box(x, 0.06, z + s * 5.1, 1.037, 0.135, 0.22, '#b2afa3')
        if (Math.abs(z) < 5) {
          b.box(x, 0.126, z + 7.47 * s, 1.046, 0.008, 0.3, '#bf9f61')
          for (let k = 0; k < 4; k++)
            b.box(x, 0.133, z + s * (7.35 + 0.07 * k), 1, 0.009, 0.025, '#d3b680')
          if (Math.floor(x) % 9 === 0) {
            b.box(x, 0.007, s * 4.69, 0.65, 0.015, 0.34, steel)
            for (let k = 0; k < 10; k++)
              b.box(x - 0.28 + k * 0.062, 0.016, s * 4.69, 0.018, 0.012, 0.32, '#88887d')
          }
        }
      }
    }
    for (let x = -143; x < 145; x += 6) {
      if (crossings.some((t) => Math.abs(x - t) < 11)) continue
      b.box(x, 0.008, z, 3, 0.012, 0.12, '#d6b765')
      for (const s of [-1, 1]) b.box(x, 0.008, z + s * 3.64, 5.86, 0.01, 0.095, line)
    }
  }
  for (let x of crossings) {
    for (let z = -133; z < 100; z += 6) {
      if (rows.some((t) => Math.abs(z - t) < 11)) continue
      b.box(x, 0.009, z, 0.14, 0.01, 3, '#dcc470')
      for (let s of [-1, 1]) b.box(x + 3.64 * s, 0.008, z, 0.083, 0.01, 5.98, line)
    }
    for (let z of rows)
      for (let s of [-1, 1]) {
        for (let i = -4; i <= 4; i++) {
          b.box(x + s * 7, 0.012, z + i, 3, 0.015, 0.48, line)
          b.box(x + i, 0.012, z + s * 7, 0.48, 0.015, 3, line)
        }
        b.box(x + s * 9.65, 0.013, z - 2.3 * s, 0.28, 0.015, 4.35, line)
        b.box(x + 2.3 * s, 0.013, z + s * 9.65, 4.35, 0.015, 0.28, line)
      }
  }
  for (let x = -130; x < 136; x += 19) {
    b.pole(x, 0.012, -1.22, 0.71, 0.021, steel)
    b.pole(x, 0.024, -1.22, 0.61, 0.01, '#555659')
    for (let n = 0; n < 5; n++) b.box(x, 0.031, -1.42 + n * 0.09, 0.43, 0.008, 0.024, steel)
  }
  for (let x of [-97, -86, -75, -64, -55, -36, -25, -14, 14, 21, 37, 48, 60, 73, 84, 98]) {
    tree(b, x, -6.03, 0.87 + rand() * 0.26)
    if (x > 0 || x < -70) tree(b, x, 6.19, 0.82 + rand() * 0.3)
  }
  for (let x of [-92, -62, -32, -11, 17, 46, 79]) {
    lamp(b, x, -5.32)
    lamp(b, x + 1, 5.32)
  }
  for (let s of [-1, 1]) {
    b.pole(s * 6.35, 1.91, s * 6.34, 0.1, 3.82, steel)
    block(s * 6.35, s * 6.34, 0.11, 0.11, 3.82)
    b.box(s * 6.35, 3.38, s * 6.34, 2.41, 0.72, 0.11, steel)
    b.panel(
      s * 6.35,
      3.38,
      s * 6.34 + 0.06,
      2.36,
      0.68,
      sign('白 马 路', '#116492', '#f6f8f3', 3.5, 'bold', 'BAIMA LU'),
    )
    b.panel(
      s * 6.35,
      3.38,
      s * 6.34 - 0.06,
      2.36,
      0.68,
      sign('白 马 路', '#116492', '#f6f8f3', 3.5, 'bold', 'BAIMA LU'),
      Math.PI,
    )
    b.box(s * 6.35, 4, s * 6.34, 0.11, 0.57, 1.98, steel)
    b.panel(
      s * 6.35 + 0.061,
      4,
      s * 6.34,
      1.94,
      0.55,
      sign('大 桥 路', '#196192', '#ffffff', 3.5, 'bold', 'DAQIAO LU'),
      Math.PI / 2,
    )
    b.panel(
      s * 6.35 - 0.061,
      4,
      s * 6.34,
      1.94,
      0.55,
      sign('大 桥 路', '#196192', '#ffffff', 3.5, 'bold', 'DAQIAO LU'),
      -Math.PI / 2,
    )
  }
}
function apartment(
  b: Batch,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  angle: number,
  near: boolean,
) {
  const color = ['#cfbb9f', '#b7aca0', '#c8b8a3', '#dfc7a6', '#c9c5ba', '#d0bda8', '#bfbba8'][
    Math.floor(rand() * 7)
  ]
  b.place(x, 0, z, angle)
  b.box(0, h / 2, 0, w, h, d, wall, 0, 0, 0, color)
  b.box(0, h, 0, w + 0.6, 0.4, d + 0.61, '#77766c')
  b.box(-w * 0.18, h + 0.7, 0, w * 0.37, 1.5, d * 0.54, '#92897b')
  if (near) block(x, z, w, d, h, angle)
  for (let y = 1.88; y < h; y += 3.05) {
    for (let i = -w / 2 + 1.7; i < w / 2 - 0.4; i += 3.4) {
      b.box(i, y, 0, 1.8, 1.51, d + 0.07, rand() > 0.85 ? winLight : glass[Math.floor(rand() * 4)])
    }
    if (near)
      for (let j = -w / 2 + 1.7; j < w / 2 - 0.4; j += 3.4) {
        b.box(j, y, 0, 0.067, 1.6, d + 0.21, '#aba99d')
        b.box(j, y - 0.86, 0, 2.14, 0.104, d + 0.38, '#9d9683')
      }
    if (near)
      for (let u = -d * 0.5 + 1.5; u < d * 0.5; u += 3.52)
        b.box(0, y, u, w + 0.08, 1.52, 1.6, '#516062')
    b.box(0, y - 1.16, 0, w + 0.29, 0.14, d + 0.35, '#9b9387')
  }
}
export function district() {
  const group = new T.Group(),
    b = new Batch(group)
  pavement(b)
  street(b)
  everyday(b)
  parkArea(b)
  lane(b)
  for (let x of [-129, -90, -69, -42, -23, 22, 47, 71, 90, 130]) {
    for (let z of [-97, -52, -32, 94])
      apartment(b, x, z, 16, 13, 13 + Math.floor(rand() * 6) * 3, 0, true)
    if (x > 0 || x === -129)
      for (let z of [31, 56]) apartment(b, x, z, 15, 14, 14 + Math.floor(rand() * 3) * 3, 0, true)
  }
  for (let s of [-1, 1]) {
    for (let z of [-114, -55, -31, -8, 17, 49, 69, 105])
      apartment(b, 160 * s, z, 19, 15, 21 + Math.floor(rand() * 6) * 3, (-s * Math.PI) / 2, false)
    for (let x = -152; x < 156; x += 24)
      apartment(b, x, s > 0 ? 127 : -218, 18, 16, 24 + Math.floor(rand() * 11) * 3, 0, false)
  }
  b.place(0, 0, 0)
  for (let x of [-97, -84, -74, -40, -31, -22]) tree(b, x, 10.8, 1.08, true)
  for (let x = -130; x < 135; x += 8) {
    tree(b, x, -118, 1.4, true)
    if (x % 24 === -10) lamp(b, x, -123, true)
  }
  riverside(b)
  for (let p of Object.values(shops)) block(p.x, p.z - 0.49, 3.08, 2.11, 2.65)
  b.finish()
  return group
}
