import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, road, tile } from '../world/materials'
import { tree } from './landmarkGreen'
import { rail, skin, surface, tau, type Landmark, type LocalBox, type P } from './landmarkShapes'
import { facade, curtain, caption, vestibule } from './mallMaterials'

const ivory = '#e4ddd3',
  steel = '#647681'
function stair(b: Batch, x: number) {
  facade(b, x, 16.69, 0, () => {
    b.box(0, 7.63, -3.74, 5.67, 15, 7.48, ivory)
    for (const s of [-1, 1]) {
      // Paired vertical recesses framed by narrow return walls.
      b.panel(s * 0.936, 7.41, 0.016, 1.108, 12.89, curtain(1, 4, 2))
      for (const d of [-1, 1]) b.box(s * 0.936 + d * 0.61, 7.41, 0.102, 0.128, 13, 0.205, '#cbc7bc')
      for (let j = 1; j < 4; j++) b.box(s * 0.936, 0.95 + j * 3.22, 0.061, 1.127, 0.176, 0.171, ivory)
      for (let j = 0; j <= 3; j++) {
        const y = 1.35 + 3.48 * j
        b.box(2.841 * s, y, -1.99, 0.036, 0.024, 3.78, '#bdbaad')
      }
      b.box(3 * s, 15.422, -3.64, 0.142, 0.52, 7.97, ivory)
      b.box(0, 15.422, -3.64 + s * 3.89, 6.14, 0.52, 0.155, ivory)
      b.box(0, 14.97, -3.64 + s * 3.96, 6.17, 0.115, 0.17, steel)
    }
    b.box(0, 15.145, -3.64, 6.19, 0.226, 8.01, '#8d9ea9')
    for (let j = -9; j <= 9; j++) b.box(j * 0.311, 15.31, -3.64, 0.048, 0.105, 7.63, '#b6c7cf')
  })
}

function porch(b: Batch) {
  b.box(0, 8.04, 14.17, 5.4, 9.37, 0.84, ivory)
  b.panel(0, 9.04, 14.614, 4.92, 5.96, curtain(6, 2))
  facade(b, 0, 14.5, 0, () => vestibule(b, 4, 5, '#9d9a8f'))
  b.box(0, 4.23, 15.17, 5.27, 1.11, 1.59, steel)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.243
    facade(b, 2.68 * Math.sin(a), 15.56 + 2.07 * Math.cos(a), a, () => {
      b.box(0, 4.21, -1.07, 0.732, 1.08, 2.45, '#b5babb')
      b.box(0, 4.68, 0.162, 0.776, 0.139, 0.16, '#d7d5ce')
      b.box(0, 3.657, -0.147, 0.77, 0.053, 0.316, light)
      b.box(0, 4.84, 0.118, 0.046, 0.243, 0.046, steel)
      b.box(0, 4.96, 0.114, 0.774, 0.055, 0.048, steel)
    })
  }
  b.box(0, 4.216, 17.785, 4.18, 0.78, 0.227, steel)
  b.panel(0, 4.216, 17.908, 4.05, 0.76, caption('常山县体育馆', '#fff2cd'))
  for (let i = 0; i < 4; i++) b.ground(0, 0.167, 17.18 + i * 0.327, 5.28, 0.062, '#878a88')
  b.ao(0, 16.16, 8.09, 5.957, 0.172)
}

// Camber is steeper at each end. The folded edge follows the same profile
// as the standing seams, including the raised cut at the two porticoes.
function shell(b: Batch) {
  const cap = (x: number, z: number, lift = 0): P => [
    26.15 * x,
    17.58 - 4.69 * x * x - 3.73 * z * z + lift,
    16.46 * z,
  ]
  const rim = (u: number, lift: number) => cap(Math.cos(u * tau), Math.sin(u * tau), lift)
  skin(
    b,
    surface('gym-crown', 96, 20, (u, t) => cap(t * Math.cos(u * tau), -t * Math.sin(u * tau))),
    [0, 0, 0],
    [1, 1, 1],
    '#d5dadd',
  )
  skin(
    b,
    surface('gym-fascia', 96, 1, (u, t) => rim(u, -0.62 * t)),
    [0, 0, 0],
    [1, 1, 1],
    '#88979f',
  )
  for (let j = 0; j < 80; j++) {
    rail(b, rim(j / 80, 0.062), rim((j + 1) / 80, 0.062), 0.133, '#adbabe')
    rail(b, rim(j / 80, -0.532), rim((j + 1) / 80, -0.532), 0.086, '#414b53')
  }
  for (let i = -19; i <= 19; i++) {
    const x = i / 20,
      z = Math.sqrt(1 - x * x)
    for (let k = -7; k < 7; k++)
      rail(b, cap(x, (z * k) / 7, 0.034), cap(x, (z * (k + 1)) / 7, 0.034), 0.043, '#a5b3b9', 0.056)
  }
  // Repaint the aerially visible inscription as type on a curved patch.
  const map = canvas(1024, 256, (g) => {
    g.fillStyle = '#29578b'
    g.font = '900 133px Microsoft YaHei'
    g.fillText('一切为了', 0, 151)
    g.fillStyle = '#d4ae43'
    g.font = '900 189px Arial'
    g.fillText('U', 524, 150)
    g.fillStyle = '#30597c'
    g.font = 'bold 42px Arial'
    g.fillText('A L L   F O R   U', 138, 207)
    g.font = 'bold 52px Microsoft YaHei'
    g.fillText('常山县体育馆', 714, 155, 299)
    g.fillStyle = '#a88d44'
    g.font = 'bold 69px Microsoft YaHei'
    g.fillText('紫港', 774, 87)
  })
  b.add(
    surface('gym-crown-type', 26, 8, (u, t) => cap((u - 0.5) * 0.77, (0.5 - t) * 0.343, 0.116)),
    0,
    0,
    0,
    1,
    1,
    1,
    new T.MeshStandardMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    0,
    0,
    0,
    undefined,
    false,
  )
}

function drum(b: Batch) {
  const point = (u: number, t: number): P => [
    23.35 * Math.sin(tau * u),
    0.12 + t * (12.45 + 0.992 * Math.cos(tau * u) ** 2),
    14.24 * Math.cos(tau * u),
  ]
  skin(b, surface('gym-exterior', 72, 1, point), [0, 0, 0], [1, 1, 1], '#d1ccbf')
  for (let j = 0; j < 60; j++) {
    const a = (j * tau) / 60
    const [x, , z] = point(j / 60, 0)
    const w = (Math.hypot(23.35 * Math.cos(a), 14.24 * Math.sin(a)) * tau) / 60
    if (Math.abs(x) < 8.24) continue
    facade(b, x, z, Math.atan2(14.24 * Math.sin(a), 23.35 * Math.cos(a)), () => {
      b.panel(0, 10.74, 0.039, w * 0.972, 2.16, curtain(2, 1, 7))
      b.box(0, 9.58, 0.116, w * 1.052, 0.18, 0.39, steel)
      b.box(0, 9.42, 0.084, w * 0.98, 0.056, 0.19, light)
      b.panel(0, 5.48, 0.044, w * 0.68, 5.87, curtain(2, 2, 6))
      b.box(-w * 0.45, 5.03, 0.134, 0.211, 8.8, 0.42, ivory)
      b.box(0, 1.012, 0.072, w * 1.03, 0.72, 0.266, '#aaa599')
    })
  }
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      facade(b, s * 13.43, d * 10.41, d === 1 ? 0 : Math.PI, () => {
        b.box(0, 3.48, 0, 5.7, 6.7, 4.22, ivory)
        b.panel(0, 3.75, 2.131, 5.22, 3.79, curtain(5, 2, s))
        b.box(0, 6.87, 0, 5.83, 0.24, 4.36, '#999e99')
        b.box(0, 7.024, 2.092, 5.82, 0.47, 0.18, ivory)
        for (let j = 0; j < 3; j++) {
          b.box(j * 0.88 + s, 7.24, 1.19, 0.714, 0.643, 0.41, '#f1e8d7')
          b.pole(j * 0.88 + s, 7.24, 1.406, 0.422, 0.04, steel, Math.PI / 2)
        }
      })
    }
}
const gardenBoxes: LocalBox[] = []
for (const s of [-1, 1])
  for (const d of [-1, 1]) {
    gardenBoxes.push(
      [s * 13.121, d * 15.783, 8.13, 4.108, 6.526],
      [s * 18.051, d * 11.995, 2.71, 2.727, 4.77],
    )
  }

// The aerial view places small planted islands between the circular drive
// and entrance towers. Keep parking within the compact game parcel.
function gymApproach(b: Batch, s: number, d: number) {
  const x = s * 13.121,
    z = d * 15.783
  b.box(x, 0.273, z, 8.13, 0.281, 4.108, '#c7c2b3')
  b.box(x, 0.418, z, 7.772, 0.151, 3.741, '#727e47')
  b.pole(s * 18.051, 0.293, d * 11.995, 2.749, 0.32, '#c3bcab')
  b.pole(s * 18.051, 0.468, d * 11.995, 2.418, 0.072, '#737449')
  for (let j = 0; j < 7; j++) {
    const u = x + s * (j - 3) * 1.058
    b.sphere(
      u,
      0.951 + 0.098 * Math.sin(j * 1.34),
      z + d * 1.082,
      1.293,
      1.165,
      1.27,
      j % 3 ? '#576a35' : '#758042',
    )
    b.sphere(u, 0.834, z - d * 1.07, 1.476, 0.836, 1.24, j % 4 ? '#854a3c' : '#6c3b31')
  }
  tree(b, x - s * 1.621, z, 6.429, s * 127 + d * 24)
  tree(b, x + s * 1.845, z - d * 0.439, 5.142, s * 671 + d * 63)
  tree(b, s * 18.051, d * 11.995, 4.774, s * 319 + d * 31)
  // Mast with a ring of adjustable floodlights.
  const p = s * 16.632
  b.pole(p, 4.922, z, 0.187, 9.367, '#aaa99d')
  b.pole(p, 0.799, z, 0.331, 1.184, '#83867d')
  b.pole(p, 9.252, z, 1.961, 0.131, '#bcbdb7')
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6,
      u = p + 0.887 * Math.sin(a),
      v = z + 0.887 * Math.cos(a)
    b.box(u, 9.487, v, 0.587, 0.421, 0.213, '#787e7d', 0.79, a)
    b.panel(u + 0.112 * Math.sin(a), 9.384, v + 0.112 * Math.cos(a), 0.531, 0.348, light, a, 0.79)
  }
  const stripe = '#dddcd3'
  for (let j = 0; j < 4; j++)
    b.ground(s * (17.967 + 2.745 * j), 0.152, d * 16.672, 0.092, 4.869, stripe)
  b.ground(s * 22.089, 0.154, d * 19.058, 8.33, 0.094, stripe)
  for (let i = 0; i < 3; i++)
    for (const dir of [-1, 1]) {
      b.box(s * (19.339 + 2.745 * i) + dir * 0.659, 0.212, d * 14.94, 0.597, 0.123, 0.194, '#484944')
      b.box(s * (19.339 + 2.745 * i) + dir * 0.659, 0.278, d * 14.94, 0.272, 0.02, 0.195, '#f4c452')
    }
}

export const gym: Landmark = {
  w: 54,
  d: 41,
  h: 18,
  boxes: [
    [0, 0, 32.6, 25.7, 15],
    [0, 0, 41.5, 18.4, 15],
    [0, 0, 46.4, 11.6, 15],
    [-4.67, 0, 7.2, 33.5, 15],
    [4.67, 0, 7.2, 33.5, 15],
    [0, 0, 6.7, 28.5, 15],
    ...gardenBoxes,
  ],
  build(b) {
    b.ground(0, 0.138, 0, 53, 40, road, 6.3)
    for (const d of [-1, 1]) {
      b.ground(0, 0.148, d * 16.694, 17.114, 5.412, tile)
      for (const s of [-1, 1]) gymApproach(b, s, d)
    }
    drum(b)
    shell(b)
    for (const d of [-1, 1])
      facade(b, 0, 0, d < 0 ? Math.PI : 0, () => {
        porch(b)
        stair(b, -5.389)
        stair(b, 5.389)
      })
    b.ao(0, 0, 53.7, 39.43, 0.15)
  },
}
