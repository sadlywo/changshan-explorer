import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, rng, night } from '../world/materials'

// All measurements are in local metres. A placement owns the transform, including yaw.
export type LocalBox = [number, number, number, number, number]
export type Landmark = {
  w: number
  d: number
  h: number
  boxes?: LocalBox[]
  /** Additional local boxes followed by a yaw in radians. */
  rotated?: [...LocalBox, number][]
  build: (b: Batch) => void
}
export type P = [number, number, number]
export const tau = 2 * Math.PI
export const stone = '#aaa597',
  dark = '#3e403e',
  timber = '#623625'
const solid = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.79 })
const curveCache = new Map<string, T.BufferGeometry>()

// A reusable sampled surface. Batch.add instances it just like a box or pole.
export function surface(key: string, n: number, m: number, sample: (u: number, t: number) => P) {
  const existing = curveCache.get(key)
  if (existing) return existing
  const xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        t = j / m
      xyz.push(...sample(u, t))
      uv.push(u, t)
      const a = j * (n + 1) + i
      if (j && i) indices.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  curveCache.set(key, g)
  return g
}

export function skin(b: Batch, g: T.BufferGeometry, p: P, size: P, tint: string, angle = 0) {
  b.add(g, ...p, ...size, solid, 0, angle, 0, new T.Color(tint))
}

export function rail(b: Batch, a: P, c: P, width: number, colour: string, depth = width) {
  const dx = c[0] - a[0],
    dy = c[1] - a[1],
    dz = c[2] - a[2]
  b.box(
    a[0] + dx / 2,
    a[1] + dy / 2,
    a[2] + dz / 2,
    width,
    depth,
    Math.hypot(dx, dy, dz) + 0.008,
    colour,
    -Math.atan2(dy, Math.hypot(dx, dz)),
    Math.atan2(dx, dz),
  )
}

// hipped roof with bowed tile courses, a lifted fascia and individual hip ridges.
export function roof(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  style: 'peak' | 'hall' | 'flat',
) {
  const peak = style === 'peak',
    flat = style === 'flat'
  const ridge = peak ? 0 : flat ? 0.68 : 0.58
  const at = (side: number, u: number, t: number): P => {
    const s = side === 0 || side === 3 ? 1 : -1,
      a = 2 * u - 1
    const lift = flat ? 0 : 0.215 * Math.pow(t, 3) * Math.pow(a, 6)
    const height = (flat ? 1 - t : Math.pow(1 - t, 1.68)) + lift
    if (side % 2 === 0) return [a * (ridge + (1 - ridge) * t), height, s * t]
    return [s * (ridge + (1 - ridge) * t), height, a * t]
  }
  const toWorld = (p: P): P => [x + (p[0] * w) / 2, y + p[1] * h, z + (p[2] * d) / 2]
  const colour = flat ? '#525968' : '#353c42'
  for (let k = 0; k < 4; k++) {
    const key = 'city-roof-' + style + k
    const tiles = surface(key, 16, flat ? 1 : 6, (u, t) => at(k, u, t))
    skin(b, tiles, [x, y, z], [w / 2, h, d / 2], colour)
    const lip = surface(key + '-edge', 16, 1, (u, t) => {
      const p = at(k, u, 1)
      p[1] -= t * 0.108
      return p
    })
    skin(b, lip, [x, y, z], [w / 2, h, d / 2], flat ? '#43484c' : '#555851')
    if (flat) continue
    const count = Math.ceil((k % 2 === 0 ? w : d) / 0.36)
    for (let i = 1; i < count; i++) {
      const u = i / count
      const from = toWorld(at(k, u, 0.79)),
        to = toWorld(at(k, u, 1))
      rail(b, from, to, 0.064, '#5a5c58', 0.052)
    }
    if (k % 2 === 0)
      for (const u of [0, 1]) {
        for (let j = 0; j < 6; j++) {
          rail(b, toWorld(at(k, u, j / 6)), toWorld(at(k, u, (j + 1) / 6)), 0.17, '#62635f', 0.18)
        }
        const tip = toWorld(at(k, u, 1))
        b.sphere(tip[0], tip[1] + 0.12, tip[2], 0.17, 0.38, 0.17, '#424644')
      }
  }
  if (ridge) b.box(x, y + h, z, w * ridge + 0.3, 0.18, 0.24, '#666760')
  if (!flat) {
    b.box(x, y - 0.128, z, w * 0.83, 0.135, d * 0.83, timber)
    b.box(x, y - 0.27, z, w * 0.73, 0.175, d * 0.73, '#80402a')
    for (const s of [-1, 1]) {
      b.box(x, y - 0.205, z + s * d * 0.406, w * 0.79, 0.051, 0.065, light)
      b.box(x + s * w * 0.406, y - 0.205, z, 0.065, 0.051, d * 0.79, light)
    }
  }
}

const silkShape = new T.SphereGeometry(0.5, 32, 16)
let redSilk: T.MeshStandardMaterial
function paper() {
  if (redSilk) return redSilk
  const map = canvas(384, 192, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 192)
    grad.addColorStop(0, '#985548')
    grad.addColorStop(0.5, '#fff2ca')
    grad.addColorStop(1, '#914d33')
    g.fillStyle = grad
    g.fillRect(0, 0, 384, 192)
    for (let x = 0; x < 384; x += 24) {
      g.fillStyle = '#381b1383'
      g.fillRect(x, 0, 2, 192)
      g.fillStyle = '#ffd89b70'
      g.fillRect(x + 2, 0, 1, 192)
    }
    g.fillStyle = '#feca77'
    for (const y of [38, 43, 148, 153]) g.fillRect(0, y, 384, 2)
  })
  redSilk = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ca4e19',
    bumpMap: map,
    bumpScale: 0.021,
  })
  night.push(redSilk)
  return redSilk
}
export function lantern(b: Batch, x: number, y: number, z: number, r = 0.4, colour = '#bc3924') {
  b.pole(x, y + r * 0.97, z, 0.023, 0.93 * r, timber)
  b.add(silkShape, x, y, z, r * 1.28, r * 1.32, r * 1.28, paper(), 0, 0, 0, new T.Color(colour))
  for (const s of [-1, 1]) b.pole(x, y + s * r * 0.56, z, r * 0.65, r * 0.118, '#d39854')
  b.pole(x, y - r * 0.89, z, r * 0.103, r * 0.57, '#b52f1a')
  b.sphere(x, y - r * 0.836, z, 0.176 * r, 0.195 * r, 0.176 * r, '#f5ae55')
  for (const s of [-1, 1])
    b.pole(x + s * r * 0.067, y - r * 1.109, z, 0.043 * r, 0.381 * r, '#a62916', 0, 0.139 * s)
}

// Transparent lettering keeps the sky visible between the raised characters.
const typeCache = new Map<string, T.Material>()
export function type(text: string, c: string, weight = 'bold') {
  const key = text + c + weight
  if (typeCache.has(key)) return typeCache.get(key)!
  const w = 768,
    h = 180
  const map = canvas(w, h, (g) => {
    g.fillStyle = c
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = weight + ' 145px KaiTi,"Microsoft YaHei",sans-serif'
    g.fillText(text, w / 2, h * 0.52, w * 0.97)
  })
  const m = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.38,
    emissiveMap: map,
    emissive: '#fff1dc',
    emissiveIntensity: 0.22,
  })
  typeCache.set(key, m)
  return m
}

let masonry: T.Material | undefined
export function courses() {
  if (masonry) return masonry
  const r = rng(28003)
  const map = canvas(768, 512, (g) => {
    g.fillStyle = '#605e54'
    g.fillRect(0, 0, 768, 512)
    for (let j = 0; j < 28; j++) {
      for (let k = -1; k < 12; k++) {
        const x = k * 64 + 32 * (j % 2),
          y = (j * 512) / 28,
          base = Math.floor(121 + 33 * r())
        g.fillStyle = 'rgb(' + base + ',' + (base - 3) + ',' + (base - 10) + ')'
        g.fillRect(x, y, 63, 17)
        g.fillStyle = '#e9e3c62e'
        g.fillRect(x, y, 62, 2)
      }
    }
    for (let i = 0; i < 1450; i++) {
      g.fillStyle = r() > 0.56 ? '#1f201817' : '#f4efe111'
      g.fillRect(768 * r(), 512 * r(), r() * 46, r() * 5)
    }
  })
  masonry = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.018, roughness: 0.87 })
  return masonry
}
