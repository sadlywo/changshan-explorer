import * as T from 'three'
import { fruitQuote } from '../save/game'
import type { Batch } from '../world/batch'
import { canvas, light, rng, sign, surface, tile } from '../world/materials'
import type { LocalBox } from './landmarkShapes'

const jade = '#316555',
  wood = '#9a683e',
  cardboard = '#c1945d',
  cream = '#e2d7bc',
  iron = '#424342'
export const fruitBoxes: LocalBox[] = [
  [0, -10.879, 21.6, 0.342, 24.8],
  [0, -4.68, 5.45, 1.226, 1.42],
  [-1.034, -5.582, 0.54, 0.45, 1.91],
  [0, -10.013, 7.6, 1.426, 2.47],
]
for (const s of [-1, 1])
  fruitBoxes.push(
    [s * 10.62, -3.83, 0.36, 14.44, 24.8],
    [s * 4.11, -0.37, 2.095, 6.48, 1.375],
    [s * 8.63, -1.35, 2.181, 6.81, 1.435],
    [s * 7.64, -8.777, 4.912, 3.25, 2.7],
  )
let screen: T.CanvasTexture | undefined
export function scaleFace(qty: number) {
  if (!screen) return
  const g = (screen.image as HTMLCanvasElement).getContext('2d')!
  g.fillStyle = '#172b22'
  g.fillRect(0, 0, 816, 154)
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.fillStyle = '#a5ebad'
  g.font = 'bold 71px Consolas,monospace'
  const { kg, perKg, total } = fruitQuote(qty)
  ;[kg.toFixed(3), perKg.toFixed(2), total.toFixed(2)].forEach((n, i) =>
    g.fillText(n, 136 + i * 272, 65),
  )
  g.font = 'bold 32px "Microsoft Yahei",sans-serif'
  ;['重量 kg', '单价 元/kg', '金额 元'].forEach((n, i) => g.fillText(n, 136 + i * 272, 126))
  screen.needsUpdate = true
}
function scales(b: Batch) {
  screen = canvas(816, 154, () => {})
  scaleFace(1)
  const digits = new T.MeshStandardMaterial({
    map: screen,
    emissiveMap: screen,
    emissive: '#d2fff6',
    emissiveIntensity: 0.78,
  })
  b.box(0, 1.076, -4.641, 5.521, 0.108, 1.342, '#cfb98c')
  b.box(0, 0.617, -4.641, 5.331, 0.877, 1.121, jade)
  for (let i = -12; i <= 12; i++) b.box(i * 0.207, 0.628, -4.057, 0.019, 0.847, 0.031, '#48725b')
  b.panel(0, 0.656, -4.018, 2.971, 0.662, sign('常山胡柚  ·  过秤装袋', jade, '#ffdc93', 4.391))
  b.box(0, 1.181, -4.547, 0.562, 0.102, 0.427, '#ede6ce')
  b.box(0, 1.251, -4.546, 0.527, 0.041, 0.406, '#9c9e95')
  for (const s of [-1, 1]) b.box(s * 0.258, 1.282, -4.546, 0.009, 0.034, 0.422, '#bdbbae')
  b.pole(0.242, 1.429, -4.827, 0.032, 0.545, iron)
  b.box(0.141, 1.704, -4.812, 0.692, 0.182, 0.076, '#485851')
  b.panel(0.141, 1.704, -4.768, 0.647, 0.13, digits)
  const random = rng(3728)
  const rind = canvas(384, 192, (g) => {
    g.fillStyle = '#e8ad31'
    g.fillRect(0, 0, 384, 192)
    for (let i = 0; i < 10526; i++) {
      g.fillStyle = random() < 0.54 ? '#91470e54' : '#fff29d6c'
      g.fillRect(384 * random(), 192 * random(), 1.47, 1.52)
    }
  })
  b.add(
    new T.SphereGeometry(0.5, 26, 17),
    0,
    1.322,
    -4.54,
    0.117,
    0.106,
    0.113,
    new T.MeshStandardMaterial({ map: rind, bumpMap: rind, bumpScale: 0.004 }),
  )
  b.pole(0, 1.379, -4.54, 0.007, 0.024, '#756438')
  b.sphere(0.044, 1.386, -4.54, 0.092, 0.011, 0.041, '#557347')
  for (let i = 0; i < 3; i++) {
    b.box(1.71, 1.425, -4.76 + i * 0.161, 0.79, 0.56, 0.162, cardboard)
    b.panel(1.71, 1.45, -4.671 + i * 0.161, 0.477, 0.199, sign('常山胡柚', '#c0955f', '#664126', 2.37))
    for (const s of [-1, 1]) b.pole(1.71 + s * 0.193, 1.777, -4.762 + i * 0.161, 0.018, 0.173, wood)
    b.pole(1.71, 1.853, -4.762 + i * 0.161, 0.023, 0.402, wood, 0, Math.PI / 2)
  }
  for (let i = 0; i < 5; i++) {
    b.box(
      -1.87,
      1.147 + i * 0.033,
      -4.631,
      1.124,
      0.029,
      0.569,
      i % 2 ? '#b79466' : '#dabb88',
      0,
      i * 0.026,
    )
  }
  b.pole(-1.25, 1.224, -4.591, 0.151, 0.174, '#cfac5e', Math.PI / 2)
  b.pole(-1.25, 1.224, -4.591, 0.104, 0.178, ivory, Math.PI / 2)
}

const ivory = '#fff1db'
export function fruitHall(b: Batch) {
  const r = rng(8953),
    wall = surface('#e2d9c0', 'wall')
  b.box(0, 1.767, -10.879, 21.6, 3.3, 0.342, wall)
  b.box(0, 3.316, -3.837, 21.6, 0.202, 14.493, cream)
  b.add(
    new T.CylinderGeometry(12.576, 12.576, 0.209, 48, 1, false, -0.928, 1.856),
    0,
    3.32,
    -4,
    1,
    1,
    1,
    cream,
  )
  b.ground(0, 0.164, -3.83, 21.58, 14.44, tile, 7)
  b.add(
    new T.CylinderGeometry(12.49, 12.49, 0.033, 48, 1, false, -0.928, 1.856),
    0,
    0.146,
    -4,
    1,
    1,
    1,
    '#b6ab94',
  )
  b.ground(0, 0.165, 5.282, 12.75, 3.885, tile, 7)
  for (const s of [-1, 1]) {
    b.box(10.62 * s, 1.767, -3.83, 0.36, 3.3, 14.44, wall)
    b.box(10.409 * s, 0.773, -3.73, 0.09, 1.243, 13.9, jade)
    b.box(10.409 * s, 1.471, -3.73, 0.092, 0.057, 13.9, wood)
    b.box(1.49 * s, 0.17, 0.95, 0.102, 0.009, 12.42, jade)
    for (const z of [-6.346, -1.96, 2.523]) {
      b.box(s * 10.364, 2.23, z, 0.11, 1.245, 2.67, '#929f9a')
      for (let i = -2; i <= 2; i++) b.box(s * 10.28, 2.23, z + i * 0.577, 0.127, 1.325, 0.051, ivory)
      for (const e of [-1, 1]) b.box(s * 10.246, 2.23 + e * 0.626, z, 0.166, 0.067, 2.693, ivory)
    }
  }
  for (let j = -2; j <= 2; j++)
    for (let k = -1; k <= 1; k++) {
      const u = j * 4.31,
        v = k * 4.465 - 2.637
      b.box(u, 3.159, v, 1.9, 0.107, 0.49, '#827e6c')
      for (const s of [-1, 1]) b.pole(u, 3.088, v + s * 0.127, 0.056, 1.731, light, 0, Math.PI / 2)
    }
  for (const z of [1.96, 5.21]) {
    b.box(0, 3.145, z, 3.871, 0.152, 0.312, wood)
    b.box(0, 3.04, z, 3.354, 0.062, 0.146, light)
  }
  const pack = sign('常山胡柚', cardboard, '#794023', 3.16)
  function parcel(x: number, y: number, z: number) {
    b.box(x, y, z, 0.874, 0.441, 0.713, cardboard)
    for (const s of [-1, 1]) b.box(x + s * 0.28, y, z, 0.032, 0.452, 0.732, '#e5ba77')
    b.panel(x, y, z + 0.36, 0.472, 0.185, pack)
    b.box(x, y + 0.141, z + 0.366, 0.187, 0.039, 0.015, wood)
  }
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 2 + (i % 3 === 0 ? 2 : 1); j++) parcel(i * 0.962, 0.398 + j * 0.454, -9.941)
  b.panel(0, 2.485, -10.65, 6.931, 1.077, sign('常山胡柚   ·   产地分选', jade, '#f6e0a9', 6.4))
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2 + Math.floor(r() * 4); j++)
        parcel((5.736 + i * 0.954) * s, 0.398 + j * 0.454, -8.277 + (i % 2) * 0.699)
    const tag = sign(s > 0 ? '鲜果区' : '精选果', jade, '#fff1ca', 3.2)
    for (const k of [0, 1]) {
      const x = s * (k ? 8.63 : 4.11),
        z = k ? -1.35 : -0.37
      b.ao(x, z, 3.874, 8.963, 0.173)
      b.box(x, 0.508, z, 1.871, 0.682, 6.2, wood)
      for (let i = -2; i <= 2; i++) {
        const v = z + 1.271 * i
        b.box(x, 0.901, v, 2.031, 0.117, 1.234, '#997145')
        for (const e of [-1, 1]) {
          b.box(x + e * 0.978, 1.004, v, 0.065, 0.204, 1.234, cardboard)
          b.box(x, 1.007, v + e * 0.588, 2.041, 0.21, 0.064, cardboard)
        }
        for (let f = -5; f <= 5; f++)
          for (let j = -3; j <= 3; j++) {
            const u = x + 0.167 * f + 0.014 * r(),
              p = v + 0.15 * j + 0.014 * r(),
              y = 1.029 + r() * 0.044 + Math.max(0, 3 - Math.abs(f)) * 0.029
            b.sphere(
              u,
              y,
              p,
              0.161,
              0.143,
              0.155,
              ['#e8b848', '#e2aa2d', '#d79125', '#e9b94b', '#c8b34b'][Math.floor(r() * 5)],
            )
            if (r() < 0.271) {
              b.pole(u, y + 0.077, p, 0.01, 0.038, '#746029')
              b.sphere(u + 0.033, y + 0.083, p, 0.105, 0.017, 0.04, '#566c32')
            }
          }
      }
      b.panel(x, 0.59, z + 3.127, 1.54, 0.477, tag)
      if (!k) {
        for (const e of [-1, 1]) b.pole(x + 0.653 * e, 2.91, z + 2.71, 0.019, 0.62, iron)
        b.box(x, 2.413, z + 2.71, 2.181, 0.756, 0.129, jade)
        b.panel(x, 2.413, z + 2.782, 2.075, 0.66, tag)
      }
    }
  }
  b.ao(0, -4.65, 8.16, 2.634, 0.18)
  scales(b)
}
