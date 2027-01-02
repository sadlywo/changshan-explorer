import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, wall, sign, rng, tile } from '../world/materials'
import { rail } from './landmarkShapes'
import { blueGlass, clearPane, lit } from './baimaGlass'

export const wood = '#5b3423',
  red = '#a63a20',
  iron = '#414038',
  zinc = '#b4b3a8'
export const ring = new T.TorusGeometry(0.5, 0.016, 6, 40)
export const steel = new T.MeshStandardMaterial({ color: '#cdcbc7', metalness: 0.31, roughness: 0.34 })
// Individual grout seams, damp lower render, rust marks and a lime tide line.
const walls = new Map<number, T.Material>()
export function aged(variant: number) {
  if (walls.has(variant)) return walls.get(variant)!
  const r = rng(875 + variant),
    map = canvas(1024, 768, (g) => {
      g.fillStyle = variant === 1 ? '#9a907c' : '#aba395'
      g.fillRect(0, 0, 1024, 768)
      if (variant !== 2) {
        const step = variant ? 32 : 6
        for (let i = 0; i < 1024; i += step)
          for (let j = 0; j < 768; j += step) {
            const c = variant ? 204 + Math.floor(28 * r()) : 119 + Math.floor(116 * r())
            g.fillStyle = 'rgb(' + c + ',' + (c - 3) + ',' + (c - 10) + ')'
            g.fillRect(i, j, step - 0.72, step - 0.78)
          }
      } else {
        g.fillStyle = '#c7b4aa'
        g.fillRect(0, 0, 1024, 612)
        g.fillStyle = '#dad3cb'
        g.fillRect(0, 616, 1024, 152)
      }
      if (variant !== 1) {
        const grad = g.createLinearGradient(0, 510, 0, 768)
        grad.addColorStop(0, '#42423400')
        grad.addColorStop(1, '#292f29b3')
        g.fillStyle = grad
        g.fillRect(0, 510, 1024, 258)
        for (let i = 0; i < 3500; i++) {
          const x = r() * 1024
          g.fillStyle = i % 2 ? '#3443301a' : '#32251c16'
          g.fillRect(x, 768, r() * 6, -r() * (62 + 27 * Math.cos(x * 0.057) + 17 * Math.sin(x * 0.016)))
        }
      }
      for (let i = 0; i < 72000; i++) {
        g.fillStyle = i % 2 ? '#45301112' : '#fffff321'
        g.fillRect(1024 * r(), 768 * r(), r() * 3, r() * 4)
      }
      for (let k = 0; k < 26; k++) {
        const x = 1024 * r(),
          y = 768 * r()
        for (let j = 0; j < 72; j++) {
          g.fillStyle = '#7335160a'
          g.fillRect(x + r() * 7, y, r() * 3, r() * 139)
        }
      }
    })
  const m = new T.MeshStandardMaterial({ map })
  walls.set(variant, m)
  return m
}
export function pipe(b: Batch, x: number, h: number, z: number) {
  b.pole(x, h / 2 + 0.112, z, 0.106, h, '#968475')
  for (let j = 0.62; j < h; j += 1.86) b.pole(x, j, z, 0.134, 0.075, iron)
  rail(b, [x, 0.4, z], [x, 0.21, z + 0.18], 0.106, '#846956')
}
function cooler(b: Batch, x: number, y: number) {
  b.box(x, y, 5.584, 0.974, 0.625, 0.417, '#bfbbae')
  const u = x - 0.116
  b.pole(u, y, 5.808, 0.524, 0.034, iron, Math.PI / 2)
  for (let k = 1; k < 5; k++) b.add(ring, u, y, 5.836, k * 0.116, k * 0.116, 0.338, zinc)
  for (let k = 0; k < 4; k++) b.box(u, y, 5.842, 0.018, 0.502, 0.018, zinc, 0, 0, k * 0.7854)
  for (let i = 0; i < 6; i++)
    b.box(x + 0.33, y - 0.142 + i * 0.064, 5.806, 0.164, 0.017, 0.025, '#847768')
  for (const i of [-1, 1]) b.box(x + i * 0.38, y - 0.35, 5.592, 0.055, 0.06, 0.53, iron)
  rail(b, [x + 0.437, y - 0.142, 5.516], [x + 0.693, y + 0.36, 5.38], 0.051, '#a49f94')
}
export function upper(b: Batch, x: number, w: number, floors: number, start: number, seed: number) {
  const h = start + floors * 3.17,
    n = Math.round(w / 3.48),
    dx = w / n
  b.box(x, (start + h) / 2, 0, w, h - start, 10.7, wall)
  for (let i = 0; i < floors; i++) {
    const y = start + 1.54 + i * 3.17
    b.panel(x, y, 5.354, w, 3.19, aged(seed % 2 === 1 ? 1 : 2))
    b.box(x, y - 1.45, 5.396, w, 0.17, 0.246, '#938371')
    for (let j = 0; j < n; j++) {
      const u = x + (j - (n - 1) * 0.5) * dx,
        ii = i * n + j + seed,
        ww = dx * 0.681
      b.box(u, y, 5.382, ww, 1.96, 0.161, ii % 2 ? '#5b605f' : '#918c7d')
      for (let k = -1; k <= 1; k++) {
        const ux = u + (k * (ww - 0.08)) / 3
        b.panel(ux, y, 5.468, ww / 3 - 0.082, 1.84, blueGlass((ii + k) % 9))
        b.box(ux, y + 0.571, 5.48, ww / 3, 0.058, 0.081, zinc)
      }
      if (ii % 4 === 0 || ii % 3 === 0) {
        for (let l = 0; l < 14; l++)
          b.box(u + ww * (l / 13 - 0.5), y - 0.5, 5.72, 0.023, 0.926, 0.023, iron)
        for (const k of [-0.95, -0.08]) {
          b.box(u, y + k, 5.72, ww, 0.045, 0.04, iron)
          for (const side of [-1, 1]) b.box(u + (side * ww) / 2, y + k, 5.56, 0.041, 0.04, 0.36, iron)
        }
        for (const s of [-1, 1]) {
          b.pole(u + s * 0.358, y - 0.816, 5.589, 0.223, 0.21, '#a85c38')
          for (let k = 0; k < 5; k++)
            b.sphere(
              u + s * 0.358 + 0.09 * Math.cos(k * 2),
              y - 0.665 + 0.11 * Math.sin(k),
              5.592,
              0.18,
              0.23,
              0.17,
              k % 2 ? '#658145' : '#405831',
            )
        }
      }
      b.box(u, y - 1.022, 5.525, ww + 0.146, 0.128, 0.405, '#aba596')
      if (ii % 4 === 2) cooler(b, u + 0.7, y - 0.938)
      b.box(u, y, -5.397, ww, 1.836, 0.105, iron)
      for (const s of [-1, 1])
        b.panel(u + s * ww * 0.241, y, -5.457, ww * 0.446, 1.71, blueGlass((ii + s) % 9), Math.PI)
    }
  }
  b.box(x, h, 0, w + 0.04, 0.21, 11.16, '#908c83')
  for (const s of [-1, 1]) b.box(x, h + 0.286, 5.205 * s, w, 0.39, 0.18, '#b0a998')
  pipe(b, x - w / 2 + 0.19, h, 5.496)
}
export function closed(
  b: Batch,
  x: number,
  w: number,
  store: string,
  tint: string,
  floors: number,
  seed: number,
) {
  b.box(x, 1.98, 0, w, 3.96, 10.69, '#a6a395')
  upper(b, x, w, floors, 3.96, seed)
  const n = Math.round(w / 1.31)
  for (let j = 0; j < n; j++) {
    const u = x + ((j - (n - 1) / 2) * (w - 0.48)) / n
    b.panel(u, 1.53, 5.372, (w - 0.48) / n - 0.049, 2.81, blueGlass((j + seed) % 9), 0, 0, '#839596')
    b.box(u, 2.328, 5.45, w / n, 0.056, 0.125, iron)
    b.box(u, 1.13, 5.446, w / n, 0.085, 0.071, tint)
  }
  for (const s of [-1, 1]) b.box(x + s * 0.12, 1.232, 5.496, 0.031, 0.541, 0.074, zinc)
  b.box(x, 3.416, 5.52, w - 0.08, 0.959, 0.48, tint)
  b.panel(x, 3.42, 5.766, w - 0.188, 0.86, sign(store, tint, '#ffefd1', w / 0.96))
  b.box(x, 3.959, 5.696, w, 0.087, 0.841, zinc)
}
export function shop(b: Batch, x: number, w: number, h: number) {
  b.box(x, 0.079, 0, w, 0.158, 10.7, iron)
  b.ground(x, 0.174, 0, w, 10.7, tile, 5)
  for (const s of [-1, 1]) {
    b.box(x + s * (w / 2 - 0.08), h * 0.5, 0, 0.16, h, 10.7, wall)
    b.box(x + s * (w / 2 - 0.191), 0.715, 0, 0.08, 1.12, 10.42, '#9fae9e')
    b.box(x + s * (w / 2 - 0.191), 1.29, 0, 0.102, 0.049, 10.42, '#764931')
  }
  b.box(x, h * 0.5, -5.272, w, h, 0.156, wall)
  b.box(x, h - 0.094, 0, w, 0.188, 10.47, '#ece4d5')
  for (const z of [3.23, -0.58, -3.98]) {
    b.box(x, h - 0.233, z, 1.43, 0.075, 0.237, iron)
    for (const s of [-1, 1]) b.pole(x, h - 0.288, z + s * 0.052, 0.054, 1.356, lit, 0, Math.PI / 2)
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w / 4 + 0.45),
      ww = w / 2 - 1.122
    b.box(u, 0.49, 5.216, ww, 0.646, 0.133, '#78392b')
    b.panel(u, 1.72, 5.23, ww, 1.82, clearPane)
    for (let k = 0; k <= 3; k++) b.box(u + ww * (k / 3 - 0.5), 1.72, 5.246, 0.055, 1.83, 0.086, red)
    for (let k = 0; k < 4; k++) b.box(u, 0.795 + 0.612 * k, 5.25, ww, 0.061, 0.096, red)
  }
  b.panel(x, 2.96, 5.236, w - 0.38, 0.714, clearPane)
  for (let k = -2; k <= 2; k++) b.box(x + (k * (w - 0.38)) / 5, 2.961, 5.249, 0.052, 0.728, 0.072, red)
  for (const y of [2.61, 2.99, 3.292]) b.box(x, y, 5.266, w - 0.28, 0.068, 0.096, red)
  for (const s of [-1, 1]) b.box(x + s * 0.932, 1.806, 5.26, 0.103, 3.247, 0.172, red)
}
export function bench(b: Batch, x: number, z: number, w: number, d: number, h = 0.955) {
  b.ao(x, z, w + 0.73, d + 0.61, 0.18)
  b.box(x, h - 0.046, z, w, 0.092, d, '#a26539')
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.box(
        x + (w / 2 - 0.074) * i,
        (h + 0.121) / 2,
        z + (d / 2 - 0.074) * j,
        0.072,
        h - 0.21,
        0.074,
        wood,
      )
  b.box(x, h - 0.164, z, w - 0.079, 0.19, d - 0.07, '#79432c')
}
