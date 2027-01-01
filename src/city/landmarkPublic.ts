import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, road, sign, tile, wall } from '../world/materials'
import { tree } from './landmarkGreen'
import { rail, roof, skin, stone, surface, tau, type as lettering } from './landmarkShapes'
import type { Landmark, LocalBox } from './landmarkShapes'

let glassSheet: T.MeshStandardMaterial | undefined
function glass() {
  if (glassSheet) return glassSheet
  const map = canvas(320, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#88a4ad')
    sky.addColorStop(0.37, '#75929e')
    sky.addColorStop(0.83, '#45606c')
    sky.addColorStop(1, '#293d44')
    g.fillStyle = sky
    g.fillRect(0, 0, 320, 512)
    g.fillStyle = '#26373e29'
    for (let i = 0; i < 8; i++) g.fillRect(i * 40, 398 + Math.sin(i * 12) * 66, 40, 200)
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = '#223644b9'
        g.lineWidth = 2
        g.strokeRect((i * 320) / 6, (j * 512) / 12, 320 / 6, 512 / 12)
        g.fillStyle = (j * 13 + i * 7) % 11 < 2 ? '#b6d5e320' : '#afcde105'
        g.fillRect((i * 320) / 6, (j * 512) / 12, 320 / 6, 512 / 12)
      }
  })
  return (glassSheet = new T.MeshStandardMaterial({ map, roughness: 0.25 }))
}

function doors(b: Batch, x: number, y: number, z: number, n: number, w: number, h: number) {
  const bay = w / n
  b.box(x, y + h * 0.5, z, w + 0.18, h, 0.125, '#213741')
  for (let i = 0; i < n; i++) {
    const mid = x + (i + 0.5 - n * 0.5) * bay
    b.box(mid, y + h * 0.5, z + 0.073, bay - 0.105, h - 0.129, 0.052, '#4d686d')
    b.box(mid, y + h * 0.57, z + 0.113, bay - 0.105, 0.046, 0.034, '#989a89')
    b.box(mid + (i % 2 === 0 ? 1 : -1) * bay * 0.34, y + 1.31, z + 0.135, 0.035, 0.67, 0.052, '#cfcbc0')
  }
  b.box(x, y + h - 0.082, z + 0.128, w, 0.094, 0.09, light)
}

export const station: Landmark = {
  w: 96,
  d: 44,
  h: 22,
  boxes: [
    [0, -6.2, 89.6, 25.5, 15.8],
    [0, 10.19, 88.24, 7.28, 1.61],
    [-35, 17.51, 0.367, 6.394, 1.18],
    [35, 17.51, 0.367, 6.394, 1.18],
    [-8, 17.51, 0.367, 6.394, 1.18],
    [8, 17.51, 0.367, 6.394, 1.18],
  ],
  build(b) {
    const cream = '#cdc5b4',
      frame = '#303e46'
    b.ground(0, 0.133, 0, 96, 44, tile)
    b.box(0, 0.888, -4.91, 90, 30.8 * 0.05, 29.18, stone)
    b.box(0, 7.75, -6.23, 88.65, 12.39, 24.97, wall, 0, 0, 0, cream)
    b.box(0, 13.8, -6.23, 91.2, 0.81, 26.33, '#8e918c')
    b.box(0, 14.24, -6.23, 93.4, 0.39, 27.44, '#dbd9d1')
    b.box(0, 14.545, -6.23, 94.36, 0.261, 28.85, '#cac5b8')
    b.box(0, 14.75, -6.23, 95.11, 0.125, 29.16, frame)
    roof(b, 0, 14.9, -6.23, 94.78, 28.95, 3.09, 'flat')
    // Station name carried above the parapet. The thin supports remain visible from the side.
    b.panel(0, 17.53, 7.818, 16.96, 3.42, lettering('常 山 站', '#bb2118'))
    for (let i = -1; i <= 1; i++) {
      for (let j of [-1, 1]) b.box(i * 5.55 + j * 0.789, 15.978, 7.59, 0.11, 2.863, 0.118, '#59656c')
      b.box(i * 5.55, 17.276, 7.535, 2.45, 0.085, 0.133, '#514e46')
    }
    for (const s of [-1, 1]) {
      const x = s * 35.13
      b.box(x, 9.168, 6.42, 17.96, 5.193, 0.54, '#ddd8cc')
      b.box(x, 6.529, 6.53, 18.156, 0.19, 0.67, cream)
      for (let i = 0; i < 6; i++) {
        const px = s * (27.991 + i * 1.614)
        b.box(px, 9.523, 6.708, 0.91, 2.225, 0.071, '#2f4044')
        b.box(px, 9.739, 6.754, 0.94, 0.083, 0.116, '#777977')
        b.box(px, 9.278, 6.738, 0.065, 1.886, 0.091, '#848583')
      }
      for (let i = 0; i < 6; i++)
        b.box(s * (38.423 + i * 0.88), 9.186, 6.691, 0.139, 3.55, 0.063, '#797768')
      for (let i = 0; i < 4; i++) {
        b.box(s * (28.93 + i * 4.11), 4.17, 6.279, 3.331, 2.8, 0.133, glass())
      }
      for (let i = 0; i < 5; i++) {
        b.box(s * 44.34, 7.18, -15.48 + i * 4.8, 0.115, 5.278, 2.476, glass())
        b.box(s * 44.48, 4.308, -15.48 + i * 4.8, 0.382, 0.289, 2.91, cream)
      }
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 7.17
      b.box(x, 7.389, 6.426, 6.39, 10.93, 0.295, glass())
      for (let k = 0; k < 3; k++) b.box(x, 6.063 + 2.156 * k, 6.605, 6.535, 0.162, 0.104, frame)
      b.box(x, 8.42, 6.615, 0.09, 7.283, 0.113, frame)
      for (const s of [-1, 1]) b.box(x + s * 3.32, 7.641, 6.511, 0.429, 11.968, 0.502, cream)
      doors(b, x, 1.644, 6.71, 4, 5.977, 3.86)
      b.box(x, 6.185, 8.233, 7.21, 0.191, 4.161, '#476169')
      b.box(x + 3.337, 6.134, 8.201, 0.112, 0.283, 4.354, frame)
      rail(b, [x + 3.337, 7.653, 6.816], [x + 3.337, 6.258, 10.184], 0.087, frame)
    }
    for (let i = -5; i <= 5; i++) b.box(i * 7.56, 7.2, -18.78, 6.073, 6.073, 0.134, glass())
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 29.1
      const txt = ['出 站 口', '进 站 口', '售 票 处'][i]
      b.box(x, 5.838, 10.38, 9.99, 1.491, 0.227, '#133562')
      b.panel(
        x,
        5.838,
        10.501,
        9.881,
        1.414,
        sign(txt, '#143669', '#fafbf3', 6.94, 'bold', ['EXIT', 'ENTRANCE', 'TICKETS'][i]),
      )
    }
    for (let j = 0; j < 9; j++) {
      const height = 0.171 * (9 - j)
      b.box(
        0,
        0.12 + height / 2,
        10.132 + j * 0.427,
        87.71,
        height,
        0.438,
        j % 2 ? '#bcb9a9' : '#b6b1a3',
      )
    }
    for (const x of [-35, -17, 0, 17, 35]) {
      b.box(x, 1.06, 11.784, 3.97, 0.45, 4.494, '#a29881', 0.383)
      b.box(x, 1.27, 11.784, 3.67, 0.507, 4.426, '#738143', 0.383)
      for (let j = 0; j < 5; j++)
        for (let k = -2; k <= 2; k++) {
          const tone = (k + j * 2) % 3 === 0 ? '#915045' : k % 2 ? '#62723f' : '#758149'
          b.sphere(x + 0.692 * k, 2.24 - j * 0.315, 10.24 + 0.785 * j, 0.812, 0.449, 0.877, tone)
        }
      for (const s of [-1, 1]) {
        const px = x + s * 2.17
        rail(b, [px, 2.635, 9.93], [px, 1.098, 13.91], 0.076, '#98998f')
        for (let j = 0; j < 5; j++)
          b.pole(px, 2.058 - 0.367 * j, 10 + 0.963 * j, 0.082, 1.04, '#99998e')
      }
    }
    for (const x of [-35, -8, 8, 35])
      for (let i = 0; i <= 5; i++) {
        const z = 14.447 + i * 1.186
        b.box(x, 0.598, z, 0.334, 0.959, 0.298, '#999e95')
        b.box(x, 1.1, z, 0.402, 0.116, 0.379, '#afb3a9')
        if (i < 5) b.box(x, 0.719, z + 0.593, 0.187, 0.324, 1.17, '#93978e')
      }
    b.ao(0, 8.31, 93, 15, 0.155)
  },
}

function tower(b: Batch, x: number, z: number, base: number, floors: number) {
  const height = floors * 3.12,
    steel = '#536675',
    edge = '#99988d'
  b.box(x, base + height / 2, z, 14, height, 12.081, glass())
  b.box(x, base + height + 1.18, z, 14, 2.36, 12.067, glass())
  for (let i = 0; i < floors; i++) {
    const y = base + i * 3.12 + 1.478
    for (const s of [-1, 1]) {
      const X = x - 1.156 * s,
        Z = z + 6.097 * s
      b.box(X, y - 0.949, Z, 11.3, 0.819, 0.42, edge)
      b.box(X, y - 0.436, Z, 11.36, 0.13, 0.522, steel)
      b.box(X, y + 0.362, Z, 11.2, 1.398, 0.128, i % 7 === 0 ? '#71929c' : '#637e8e')
      b.box(x + 7.102 * s, y - 0.876, z - 0.695 * s, 0.419, 0.637, 10.083, edge)
      b.box(x + 7.102 * s, y - 0.466, z - 0.695 * s, 0.416, 0.119, 10.254, steel)
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const px = x + (j * 1.476 - 6.316) * s
      b.box(px, base + height / 2, z + s * 6.192, 0.07, height, 0.144, steel)
      b.box(x + 7.041 * s, base + height / 2, z - s * (j * 1.346 - 5.67), 0.114, height, 0.07, steel)
    }
    b.box(x + s * 7.012, base + height + 2.441, z, 0.19, 0.152, 12.17, steel)
    b.box(x, base + height + 2.441, z + s * 6.023, 14.18, 0.152, 0.163, steel)
  }
}

export const mall: Landmark = {
  w: 48,
  d: 31,
  h: 65,
  boxes: [
    [0, -3.52, 46.66, 22.19, 16.1],
    [0, 9.1, 19, 3.18, 14],
    [0, 11.31, 13.2, 1.59, 14],
  ],
  build(b) {
    b.ground(0, 0.14, 0, 47.9, 30.9, tile)
    b.box(0, 7.643, -3.51, 46.515, 15.057, 22.014, wall, 0, 0, 0, '#dccab1')
    b.box(0, 15.289, -3.51, 47.396, 0.41, 22.891, '#4d5657')
    for (const s of [-1, 1]) {
      tower(b, s * 12.91, -5, 15.41, s === 1 ? 15 : 13)
      for (let i = 0; i < 7; i++) {
        b.box(s * (10.983 + 1.825 * i), 8.14, 7.534, 1.247, 12.261, 0.238, glass())
        b.box(s * (11.716 + 1.825 * i), 8.015, 7.837, 0.334, 13.965, 0.707, '#cdb99f')
        b.box(s * 23.278, 8.13, -12.504 + 3.018 * i, 0.25, 12.271, 2.215, glass())
        b.box(s * 23.566, 7.99, -11.037 + 3.018 * i, 0.65, 13.823, 0.354, '#cdb99f')
      }
      doors(b, s * 15.282, 0.177, 8.021, 6, 8.18, 3.531)
      b.box(s * 15.282, 4.503, 8.337, 9.29, 0.419, 1.818, '#3d4f55')
      b.box(s * 15.282, 4.231, 9.118, 8.945, 0.06, 0.079, light)
      for (let j = 0; j < 4; j++)
        b.box(s * (4.348 + j * 5.075), 8.219, -14.575, 3.611, 8.278, 0.19, glass())
    }
    const n = 15
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * 0.137
      const x = Math.sin(a) * 12.94,
        z = Math.cos(a) * 12.94 - 0.986
      b.box(x, 9.78, z, 1.833, 10.546, 0.313, glass(), 0, a)
      b.box(x, 15.104, z, 1.971, 0.41, 0.76, '#404e51', 0, a)
      b.box(x, 4.54, z, 2.112, 0.631, 1.284, '#465459', 0, a)
      b.box(x, 4.222, z, 2.082, 0.071, 1.203, light, 0, a)
      b.box(x + Math.cos(a) * 0.87, 9.823, z - Math.sin(a) * 0.87, 0.111, 10.253, 0.58, '#3f565d', 0, a)
      if (Math.abs(a) > 0.485) b.box(x, 2.25, z, 1.9, 4.28, 0.51, '#b7a88e', 0, a)
    }
    b.box(0, 2.282, 9.678, 13.287, 4.265, 3.689, '#323735')
    doors(b, 0, 0.15, 11.531, 10, 12.778, 3.789)
    for (let i = -2; i <= 2; i++) b.box(2.6 * i, 15.907, 11.549, 0.083, 1.567, 0.085, '#566568')
    b.panel(0, 16.398, 11.972, 14.673, 2.744, lettering('东方广场', '#ac362c'))
    b.ao(0, 9.5, 46, 11.91, 0.153)
  },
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
    const ring = (height: number, x: number, z: number) =>
      skin(
        b,
        surface('arena-ring', 56, 1, (u, t) => [Math.cos(u * tau), t, Math.sin(u * tau)]),
        [0, 0.12, 0],
        [x, height, z],
        '#bdbaa9',
      )
    ring(11.16, 23.63, 14.317)
    skin(
      b,
      surface('arena-shoulder', 56, 1, (u, t) => [
        Math.cos(u * tau),
        t * (1.44 + Math.sin(u * tau) ** 2 * 1.72),
        Math.sin(u * tau),
      ]),
      [0, 11.14, 0],
      [23.617, 1, 14.313],
      '#5b6e73',
    )
    for (let i = 0; i < 56; i++) {
      const a = (tau * i) / 56
      const theta = Math.atan2(14.36 * Math.sin(a), 23.65 * Math.cos(a))
      const x = 23.65 * Math.sin(a),
        z = 14.36 * Math.cos(a)
      if (Math.abs(x) > 9) {
        b.box(x, 5.69, z, 1.11, 6.331, 0.253, glass(), 0, theta)
        b.box(
          x + 0.621 * Math.cos(theta),
          5.742,
          z - 0.621 * Math.sin(theta),
          0.19,
          7.053,
          0.51,
          '#d6d1c2',
          0,
          theta,
        )
      }
      b.box(x, 10.755, z, 2.703, 0.252, 0.285, '#c8c6b7', 0, theta)
      b.box(x, 1.06, z, 2.703, 0.58, 0.302, '#9a9b92', 0, theta)
    }
    for (const s of [-1, 1])
      for (const side of [-1, 1]) {
        const x = s * 5.389,
          z = side * 13.088
        b.box(x, 7.66, z, 5.65, 15.08, 7.619, '#d8d4c8')
        b.box(x, 15.226, z, 6.243, 0.35, 7.932, '#a8aba9')
        for (const j of [-1, 1]) {
          b.box(x + j * 2.967, 15.531, z, 0.147, 0.384, 7.718, '#d4d3cd')
          b.box(x, 15.531, z + j * 3.833, 6.072, 0.384, 0.156, '#deded3')
        }
        for (let i = -3; i <= 3; i++) b.box(x + i * 0.78, 15.421, z, 0.068, 0.088, 7.556, '#b7bebd')
        for (let i = -1; i <= 1; i++) {
          b.box(x + i * 1.397, 7.522, side * 16.955, 0.973, 11.824, 0.275, glass())
          b.box(x + i * 1.397, 7.522, side * 17.155, 0.995, 0.338, 0.242, '#ddddce')
        }
      }
    const canopy = surface('arena-roof', 64, 12, (u, t) => {
      const z = Math.sin(tau * u) * t,
        x = Math.cos(tau * u) * t
      const y = 1 - z * z * 0.63 - x * x * 0.94
      return [x, y, z]
    })
    skin(b, canopy, [0, 11.24, 0], [26.163, 5.95, 16.476], '#d3d5d4')
    for (let i = -8; i <= 8; i++) {
      const x = i / 9,
        limit = Math.sqrt(1 - x * x)
      const point = (t: number): [number, number, number] => {
        const z = t * limit
        return [x * 26.163, 11.28 + 5.95 * (1 - z * z * 0.63 - x * x * 0.94), z * 16.476]
      }
      for (let j = -6; j < 6; j++) rail(b, point(j / 6), point((j + 1) / 6), 0.051, '#b4bdc0', 0.067)
    }
    skin(
      b,
      surface('arena-trim', 64, 1, (u, t) => [
        Math.cos(u * tau),
        0.06 + 0.31 * Math.sin(tau * u) ** 2 - 0.077 * t,
        Math.sin(u * tau),
      ]),
      [0, 11.24, 0],
      [26.163, 5.95, 16.476],
      '#989e9e',
    )
    b.box(0, 6.711, 14.317, 5.513, 12.972, 0.245, glass())
    b.box(0, 4.016, 15.393, 5.287, 0.323, 3.524, '#acb1b1')
    for (let j = -2; j <= 2; j++) b.box(j * 0.912, 3.829, 15.961, 0.083, 0.056, 1.566, light)
    b.box(0, 0.167, 16.552, 5.382, 0.047, 3.871, '#c1bdaf')
    for (let j = 0; j < 3; j++) b.ground(0, 0.195, 17.662 + j * 0.343, 5.329, 0.069, '#807e72')
    doors(b, 0, 0.184, 14.629, 4, 5.187, 3.544)
    b.panel(0, 5.235, 14.687, 5.392, 1.41, lettering('常山县体育馆', '#ece0bf'))
    b.ao(0, 0, 53.7, 39.43, 0.15)
  },
}

export const museum: Landmark = {
  w: 51,
  d: 35,
  h: 18,
  boxes: [
    [-14.985, -2.1, 18.071, 25.6, 15],
    [13.23, -3.48, 21.38, 23.71, 16],
    [-1.722, -5.74, 8.43, 18.93, 12],
  ],
  build(b) {
    // An original civic gallery with two offset stone volumes and a recessed glazed foyer.
    b.ground(0, 0.135, 0, 50.8, 34.81, tile)
    b.box(-1.66, 6.387, -5.736, 8.825, 12.54, 18.992, glass())
    for (let i = 0; i < 5; i++) b.box(-5.832 + 2.06 * i, 6.464, 3.944, 0.08, 12.455, 0.27, '#414a48')
    doors(b, -1.54, 0.169, 4.137, 6, 8.667, 3.776)
    b.box(-0.54, 5.498, 7.908, 24.137, 0.51, 10.913, '#9d8660')
    b.box(-0.54, 5.208, 13.239, 23.563, 0.066, 0.11, light)
    for (let i = 0; i < 22; i++) b.box(-6.474 + i * 0.536, 5.142, 8.921, 0.14, 0.144, 8.93, '#86583c')
    for (const s of [-1, 1]) {
      const x = s === 1 ? 13.23 : -14.985,
        z = s === 1 ? -3.48 : -2.1,
        w = s === 1 ? 21.38 : 18.071,
        d = s === 1 ? 23.71 : 25.6
      const front = z + d / 2
      b.box(x, 3.223, z, w, 6.215, d, glass())
      for (let i = 0; i < 11; i++) {
        b.box(x + (i * 0.1 - 0.5) * w, 3.226, front + 0.183, 0.176, 6.213, 0.433, '#5e615d')
      }
      b.box(x, 9.718, z, w + 0.86, 7.157, d + 0.724, s > 0 ? '#d4c9b8' : '#c3b092')
      for (let j = 0; j < 4; j++)
        b.box(x, 7.296 + j * 1.532, front + 0.383, w + 0.79, 0.061, 0.073, '#a89780')
      for (let i = 0; i < 10; i++) {
        b.box(x + (i * 0.1 - 0.453) * w, 10.023, front + 0.393, 0.045, 5.79, 0.062, '#a49177')
      }
      for (let i = 0; i < 16; i++) {
        b.box(x + s * (w / 2 + 0.464), 9.339, z + (i / 16 - 0.45) * d, 0.212, 6, 0.498, '#493c30')
      }
      for (let i = 0; i < 9; i++)
        b.box(x + (i * 0.112 - 0.45) * w, 10.485, z - d / 2 - 0.414, 0.906, 4.631, 0.229, glass())
      b.box(x, 14.294, z, w - 0.81, 2.13, d - 1.045, glass())
      b.box(x, 15.577, z, w + 1.283, 0.57, d + 1.27, '#645e52')
      for (const k of [-1, 1]) b.box(x + k * w * 0.24, 16.347, z, 6.297, 1.24, 4.461, '#a49e8f')
    }
    b.box(-15.34, 9.786, 11.334, 13.52, 2.98, 0.567, '#b5a182')
    b.panel(-15.34, 9.786, 11.629, 12.193, 2.706, lettering('文 化 馆', '#3b322b'))
    b.ao(0, 6.514, 47.12, 18.39, 0.149)
  },
}
