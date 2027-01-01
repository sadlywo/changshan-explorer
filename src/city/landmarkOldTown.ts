import type { Batch } from '../world/batch'
import { light, parkTile, sign, wall, winLight } from '../world/materials'
import { courses, lantern, rail, roof, skin, stone, surface, tau, timber } from './landmarkShapes'
import type { Landmark, LocalBox } from './landmarkShapes'

function timberFloor(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  bays: number,
) {
  b.box(x, y + h * 0.5, z, w, h, d, '#582e20')
  for (const s of [-1, 1]) {
    const face = z + s * (d * 0.5 + 0.019)
    b.box(x, y + 0.47, face, w + 0.2, 0.56, 0.18, '#7c3e28')
    b.box(x, y + h - 0.27, face, w + 0.3, 0.21, 0.31, '#94452e')
    const step = w / bays
    for (let i = 0; i < bays; i++) {
      const mid = x - w * 0.5 + step * (i + 0.5)
      b.box(mid, y + h * 0.56, face, step - 0.32, h * 0.53, 0.09, winLight)
      for (let j = -2; j <= 2; j++)
        b.box(mid + j * step * 0.143, y + h * 0.56, face + s * 0.06, 0.048, h * 0.53, 0.055, timber)
      for (let j = 0; j < 3; j++)
        b.box(mid, y + h * (0.36 + j * 0.21), face + s * 0.06, step - 0.29, 0.054, 0.056, timber)
    }
    for (let i = 0; i <= bays; i++) {
      const px = x - w * 0.5 + i * step
      b.pole(px, y + h * 0.5, face + s * 0.19, 0.227, h, '#763724')
      b.box(px, y + h - 0.14, face + s * 0.23, 0.51, 0.16, 0.63, '#9a5232')
      b.box(px, y + h - 0.27, face + s * 0.23, 0.34, 0.115, 0.41, '#a05c37')
    }
    for (let i = 0; i < 3; i++) {
      b.box(x, y + 0.175 + i * 0.319, face + s * 0.57, w + 0.75, 0.078, 0.102, '#873c23')
      b.box(x + s * (w * 0.5 + 0.36), y + 0.175 + i * 0.319, z, 0.102, 0.078, d + 1.13, '#873c23')
    }
    for (let i = 0; i <= bays * 3; i++) {
      b.box(x - w * 0.5 + (i * w) / (bays * 3), y + 0.48, face + s * 0.567, 0.087, 0.76, 0.088, timber)
    }
    for (const j of [-1, 0, 1]) {
      b.box(
        x + s * (w * 0.5 + 0.07),
        y + h * 0.55,
        z + j * d * 0.26,
        0.082,
        h * 0.51,
        d * 0.207,
        winLight,
      )
      for (let i = -1; i <= 1; i++)
        b.box(
          x + s * (w * 0.5 + 0.12),
          y + h * 0.55,
          z + j * d * 0.26 + i * 0.192,
          0.062,
          h * 0.51,
          0.038,
          timber,
        )
    }
  }
}

function gate(b: Batch) {
  const front = 9.65,
    back = 3.65,
    z = (front + back) * 0.5,
    r = 2.47,
    spring = 2.35
  for (const s of [-1, 1]) {
    b.box(s * 6.085, 3.135, z, 7.23, 6.03, 6, courses())
    b.box(s * 6.22, 0.42, z, 7.09, 0.61, 6.25, '#777568')
    b.box(s * 6.36, 5.91, z, 7.11, 0.19, 6.21, '#a79e8d')
    b.box(s * 2.67, 1.275, z, 0.366, 2.32, 6.17, '#aaa698')
    b.box(s * 2.72, spring, z, 0.56, 0.16, 6.28, '#888371')
    for (let i = 0; i < 12; i++) {
      for (const edge of [-1, 1])
        b.box(s * (0.42 + i * 0.79), 6.41, z + edge * 2.951, 0.42, 0.58, 0.261, '#868579')
    }
  }
  // Two spandrels and a vaulted soffit leave a genuinely open passage.
  const arch = surface('beimen-face', 28, 1, (u, t) => [
    r * Math.cos(u * Math.PI),
    spring + Math.sin(u * Math.PI) * r * (1 - t) + (6.15 - spring) * t,
    0,
  ])
  const pos = arch.getAttribute('position'),
    uv = arch.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 7.23, (pos.getY(i) - 0.12) / 6.03)
  const vault = surface('beimen-vault', 28, 1, (u, t) => [
    r * Math.cos(u * Math.PI),
    spring + Math.sin(u * Math.PI) * r,
    (t - 0.5) * 6.02,
  ])
  skin(b, vault, [0, 0, z], [1, 1, 1], '#817c6d')
  for (const face of [front, back]) {
    b.add(arch, 0, 0, face, 1, 1, 1, courses(), 0, face === front ? 0 : Math.PI)
    for (let i = 0; i < 31; i++) {
      const a = ((i + 0.5) * Math.PI) / 31
      b.box(
        2.676 * Math.cos(a),
        spring + 2.676 * Math.sin(a),
        face,
        0.41,
        0.253,
        0.18,
        i % 3 ? '#b0aa9b' : '#a29d8f',
        0,
        0,
        a,
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) b.box(s * 2.45, 1.69, back + 0.66 + i * 1.56, 0.063, 0.46, 0.133, light)
  }
  b.box(0, 6.185, z, 19.75, 0.24, 6.38, '#b3aa98')
  for (const s of [-1, 1])
    for (const dx of [-1, 1]) {
      const x = dx * 8.81
      b.box(x, 2.18, z + s * 3.056, 0.373, 3.951, 0.201, '#868273')
      b.box(x, 4.158, z + s * 3.07, 0.661, 0.23, 0.278, '#aaa496')
    }
  timberFloor(b, 0, 6.46, z, 11.42, 2.48, 4.81, 5)
  roof(b, 0, 9.09, z, 16.4, 9.11, 1.89, 'hall')
  timberFloor(b, 0, 9.69, z, 9.25, 2.32, 3.56, 5)
  roof(b, 0, 12.16, z, 13.07, 7.42, 2.2, 'hall')
  for (const i of [-1, 1]) {
    lantern(b, i * 6.19, 8.19, 10.08, 0.68)
    lantern(b, i * 6.19, 8.19, 3.26, 0.68)
    lantern(b, i * 4.86, 11.22, 9.23, 0.49)
  }
  b.box(0, 7.974, 9.47, 3.74, 1.095, 0.197, '#996529')
  b.panel(0, 7.974, 9.573, 3.59, 0.979, sign('北 门 街', '#30281f', '#e3ba73', 3.65))
}

function lanes(b: Batch) {
  // Two different eave lines, recessed wooden door panels and plastered party walls.
  for (const s of [-1, 1]) {
    const x = 8.45 * s,
      face = s * 4.79,
      h = s === 1 ? 6.89 : 7.62
    b.box(x, h / 2 + 0.12, -4.86, 7.25, h, 13.76, wall, 0, 0, 0, s > 0 ? '#d9cfc0' : '#f6eee1')
    b.box(x, 0.65, -4.86, 7.36, 1.07, 13.82, courses())
    b.box(x, 3.52, -4.86, 7.58, 0.44, 13.92, '#644231')
    for (let i = 0; i < 2; i++) {
      const z = -8.32 + i * 6.92
      b.box(x, h + 0.143, z, 7.92, 0.103, 6.18, '#2e3338')
      for (const signum of [-1, 1]) {
        b.box(x + 1.968 * signum, h + 0.88, z, 4.413, 0.24, 6.85, '#3b3a36', 0, 0, -signum * 0.408)
      }
      b.box(x, h + 1.839, z, 0.29, 0.304, 6.95, '#565649')
      b.box(face - 0.45 * s, 3.79, z, 1.56, 0.19, 6.76, '#3b3b36', 0, 0, s * 0.278)
      b.box(face - 1.15 * s, 3.43, z, 0.09, 0.073, 6.7, light)
      for (let j = -2; j <= 2; j++) {
        const p = z + j * 1.154
        b.box(face - 0.09 * s, 1.75, p, 0.19, 3.19, 1.095, '#5a3928')
        b.box(face - 0.194 * s, 2, p, 0.051, 1.75, 0.96, j === 0 ? '#2e261e' : winLight)
        b.box(face - 0.194 * s, h - 0.99, p, 0.093, 1.39, 0.96, winLight)
        for (let k = -1; k <= 1; k++) {
          b.box(face - 0.241 * s, 2, p + 0.203 * k, 0.051, 1.76, 0.045, timber)
          b.box(face - 0.266 * s, h - 0.99, p + 0.203 * k, 0.054, 1.39, 0.043, timber)
        }
        b.box(face - 0.251 * s, 2.25, p, 0.08, 0.067, 0.97, timber)
        b.box(face - 0.239 * s, 0.67, p, 0.09, 0.056, 0.9, '#906143')
      }
      for (const end of [-1, 1]) {
        b.pole(face - 0.67 * s, 1.89, z + end * 2.99, 0.19, 3.5, '#80452a')
        b.pole(face - 0.67 * s, 0.394, z + end * 2.99, 0.31, 0.52, stone)
        lantern(b, face - 0.89 * s, 2.959, z + end * 2.14, 0.392)
      }
      const plaque = sign(
        (s > 0 ? ['贡 面 坊', '纸 伞 铺'] : ['糕 饼 房', '老 茶 馆'])[i],
        '#482821',
        '#ffe3a1',
        3.8,
      )
      b.panel(face - 0.736 * s, 3.026, z, 2.79, 0.732, plaque, -Math.PI * 0.5 * s)
    }
    for (const z of [-11.86, -4.85, 2.02]) {
      for (let i = 0; i <= 2; i++) {
        const w = 7.61 - i * 2.8
        b.box(x, h + 0.47 + 0.64 * i, z, w, 0.85, 0.26, '#d5cabc')
        b.box(x, h + 0.88 + 0.64 * i, z, w + 0.21, 0.152, 0.427, '#414038')
      }
    }
    const cx = s * 3.17,
      cz = s * 2.93 - 5.4
    b.pole(cx, 1.34, cz, 0.086, 2.53, timber)
    b.pole(cx, 0.78, cz, 1.15, 0.114, '#865635')
    skin(
      b,
      surface('old-umbrella', 12, 1, (u, t) => [
        (1 - t) * Math.cos(u * tau),
        t,
        (1 - t) * Math.sin(u * tau),
      ]),
      [cx, 2.18, cz],
      [1.18, 0.49, 1.18],
      '#b33a25',
    )
  }
  for (let j = 0; j < 4; j++) {
    const z = -1.2 - j * 2.8
    for (let i = -4; i <= 4; i++) {
      const p = (a: number): [number, number, number] => [a * 0.954, 4.29 + 0.034 * a * a, z]
      if (i < 4) rail(b, p(i), p(i + 1), 0.022, '#483426')
      const [x, y] = p(i)
      const h = 0.393 + ((j * 11 + i + 4) % 3) * 0.058
      b.pole(x, y - 0.145, z, 0.017, 0.29, timber)
      b.pole(x, y - 0.28 - h / 2, z, 0.28, h, (j + i) % 2 ? light : winLight)
      b.pole(x, y - 0.28, z, 0.31, 0.04, '#9b3e28')
      b.pole(x, y - 0.28 - h, z, 0.31, 0.044, '#a03521')
    }
  }
}

export const beimen: Landmark = {
  w: 26,
  d: 25,
  h: 14.5,
  boxes: [
    [-6.085, 6.65, 7.26, 6.17, 6.53],
    [6.085, 6.65, 7.26, 6.17, 6.53],
    [-8.19, -4.88, 8.03, 14.16, 7.6],
    [8.19, -4.88, 8.03, 14.16, 7.2],
    [-3.17, -8.33, 1.18, 1.18, 2.49],
    [3.17, -2.47, 1.18, 1.18, 2.49],
  ],
  build(b) {
    b.ground(0, 0.139, 0, 25.6, 24.9, parkTile)
    for (const s of [-1, 1]) b.ground(s * 1.99, 0.142, 0, 0.092, 24.7, '#837b72')
    b.ao(0, 6.72, 24, 11.47, 0.145)
    lanes(b)
    gate(b)
  },
}

const posts: LocalBox[] = []
for (const x of [-2.52, 2.52]) for (const z of [-2.52, 2.52]) posts.push([x, z, 0.454, 0.454, 4.1])
for (const side of [-1, 1]) posts.push([side * 2.52, 0, 0.485, 4.88, 1.1])
export const pavilion: Landmark = {
  w: 9,
  d: 9,
  h: 8,
  boxes: posts,
  build(b) {
    b.box(0, 0.133, 0, 6.29, 0.062, 6.29, '#b8b4a3')
    b.ground(0, 0.168, 0, 5.82, 5.82, parkTile)
    b.ao(0, 0, 8.91, 8.91, 0.17)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        const x = s * 2.52,
          z = j * 2.52
        b.pole(x, 2.063, z, 0.291, 3.8, '#813f29')
        b.pole(x, 0.385, z, 0.475, 0.452, stone)
        b.pole(x, 0.587, z, 0.372, 0.198, '#8c8b80')
        for (let i = 0; i < 3; i++)
          b.box(x, 3.304 + i * 0.163, z, 0.53 + i * 0.23, 0.17, 0.51 + i * 0.23, '#633c29')
        rail(b, [x, 2.85, z], [x - 0.87 * s, 3.45, z], 0.116, timber, 0.139)
        rail(b, [x, 2.85, z], [x, 3.45, z - 0.87 * j], 0.116, timber, 0.139)
        lantern(b, x, 3.22, z + 0.721 * j, 0.334)
      }
      const x = s * 2.52
      b.box(x, 0.595, 0, 0.484, 0.139, 4.947, '#994d28')
      b.box(x, 0.987, 0, 0.123, 0.104, 4.951, timber)
      for (let i = -5; i <= 5; i++) b.box(x, 0.772, 0.444 * i, 0.087, 0.55, 0.091, timber)
      b.box(x, 3.464, 0, 0.225, 0.271, 5.731, timber)
      b.box(0, 3.464, x, 5.731, 0.271, 0.225, timber)
    }
    roof(b, 0, 3.92, 0, 8.4, 8.4, 2.37, 'peak')
    b.box(0, 5.52, 0, 3.016, 1.184, 3.016, '#6c3827')
    for (let i = -3; i <= 3; i++)
      for (const s of [-1, 1]) {
        b.box(i * 0.371, 5.454, 1.534 * s, 0.228, 0.49, 0.076, winLight)
        b.box(1.534 * s, 5.454, i * 0.371, 0.076, 0.49, 0.228, winLight)
      }
    roof(b, 0, 6.126, 0, 5.774, 5.774, 1.44, 'peak')
    b.pole(0, 7.656, 0, 0.18, 0.426, '#3a3e3b')
    b.sphere(0, 7.79, 0, 0.259, 0.372, 0.259, '#978264')
  },
}
