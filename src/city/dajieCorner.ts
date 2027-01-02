import * as T from 'three'
import { block, type Batch } from '../world/batch'
import { panel, plaster, runoff } from './facadeAtlas'
import { flowerBox } from './facadeLife'
import { floristBody, floristRoom } from './florist'
import { cornerRadius as radius, floristLot, type DajieProfile } from './dajie'
import type { Lot } from './types'

// L05 east end. Keep the turn and its north return on the same footprint in
// both LODs. No original elevation is available for the corner storefront.
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 40)
const quarter = new T.CylinderGeometry(0.5, 0.5, 1, 10, 1, false, 0, Math.PI / 2)
const wing = 4.3,
  stretch = 5.45
export function cornerBody(l: Lot) {
  const [x, z, , w, d, h] = l
  floristBody(floristLot(l))
  const cx = x + w / 2 - radius,
    cz = z + d / 2 - radius
  block(cx + radius / 2, z - radius / 2, radius, d - radius, h)
  block(x + (w - wing) / 2, z - (d + stretch) / 2, wing, stretch, h)
  for (let j = 0; j < 8; j++) {
    const dz = (radius * (j + 0.5)) / 8
    const dx = Math.sqrt(radius * radius - dz * dz)
    block(cx + dx / 2, cz + dz, dx, radius / 8, h)
  }
}
export function cornerHouse(b: Batch, l: Lot, profile: DajieProfile, hi: boolean) {
  const [, , , w, d, h] = l
  const { trim, tint, shop, floors } = profile
  const r = radius,
    cx = w / 2 - r,
    cz = d / 2 - r,
    eave = h - 1.319
  const parent = b.parent.clone()
  const bottom = hi ? 3.23 : 0
  const wall = (x: number, z: number, width: number, depth: number) => {
    b.box(x, (eave + bottom) / 2, z, width, eave - bottom, depth, plaster(), 0, 0, 0, tint)
    b.box(x, eave + 0.19, z, width + 0.21, 0.38, depth + 0.21, '#a8a291')
  }
  wall(0, -r / 2, w, d - r)
  wall(-r / 2, d / 2 - r / 2, w - r, r)
  wall((w - wing) / 2, -(d + stretch) / 2, wing, stretch)
  b.add(drum, cx, (eave + bottom) / 2, cz, r * 2, eave - bottom, r * 2, tint)
  b.add(drum, cx, eave + 0.19, cz, 2 * r + 0.21, 0.38, 2 * r + 0.21, '#a8a291')
  b.box(-1.29, eave + 0.66, -2.85, 3.95, 1.32, 3.49, '#baad99')
  if (!hi) return
  b.add(quarter, cx, 1.65, cz, r * 2, 3.3, r * 2, tint)
  b.box(cx + r / 2, 1.65, -r / 2, r, 3.3, d - r, tint)
  b.box((w - wing) / 2, 1.65, -(d + stretch) / 2, wing, 3.3, stretch, tint)
  const stone = '#c5beab',
    iron = '#485350',
    base = 3.71,
    step = (eave - base) / (floors - 1)
  function frame(x: number, z: number, a: number) {
    b.parent
      .copy(parent)
      .multiply(new T.Matrix4().makeTranslation(x, 0, z))
      .multiply(new T.Matrix4().makeRotationY(a))
  }
  function strip(width: number, count: number, curved = false, entrance = false) {
    const bay = width / count
    for (let k = 0; k < floors; k++) {
      const y = k === 0 ? 0 : base + (k - 1) * step
      const mid = y + (k === 0 ? 1.55 : step * 0.53)
      const tall = k === 0 ? 2.25 : 1.86
      const depth = k === 0 ? 0.65 : 0.26
      const edge = k === 0 ? base - 0.07 : y + step - 0.036
      b.box(0, edge, depth / 2, width + 0.06, 0.15, depth + 0.052, stone)
      b.box(0, edge - 0.113, 0.09, width + 0.038, 0.078, 0.223, trim)
      if (k === 0 && entrance) continue
      b.box(0, mid - tall / 2 - 0.06, 0.05, width + 0.015, 0.123, 0.165, stone)
      b.box(0, mid, 0.034, width + 0.012, tall + 0.04, 0.08, trim)
      for (let j = 0; j < count; j++) {
        const u = bay * (j + 0.5 - count / 2)
        panel(b, k === 0 ? 45 : curved ? 44 : 34 + ((j + 2 * k) % 7), u, mid, 0.081, bay - 0.081, tall)
        b.box(u - bay / 2 + 0.027, mid, 0.109, 0.061, tall + 0.15, 0.16, iron)
        b.box(u, mid + tall * 0.237, 0.115, bay, 0.051, 0.105, '#ddd5bf')
        if (!curved) b.box(u, mid, 0.119, 0.048, tall, 0.095, stone)
        if (k === 0 || (k === 1 && j % 3 === 0 && !curved))
          flowerBox(b, u, mid - tall / 2, 0.216, bay * 0.9, j + k)
      }
    }
    b.box(0, 3.119, 0.071, width + 0.021, 0.8, 0.201, trim)
    if (!curved) runoff(b, 0, eave - 0.2, 0.012, width, 0.396)
  }
  frame(-r / 2, d / 2, 0)
  strip(w - r, 4, false, true)
  frame(-r / 2, 0, 0)
  floristRoom(b, w - r, d)
  frame(-r / 2, d / 2, 0)
  panel(b, shop, 0, 3.113, 0.181, 4.36, 0.801)
  for (let j = 0; j < 8; j++) {
    const arc = Math.PI / 16,
      a = (j + 0.5) * arc
    frame(cx + r * Math.sin(a), cz + r * Math.cos(a), a)
    strip(2 * r * Math.tan(arc / 2), 1, true)
  }
  const side = d - r + stretch
  frame(w / 2, cz - side / 2, Math.PI / 2)
  strip(side, 6)
  panel(b, shop, -side * 0.22, 3.113, 0.181, 4.36, 0.801)
  for (const [x, z, width, a] of [
    [-w / 2, 0, d, -Math.PI / 2],
    [w / 2 - wing, -(d + stretch) / 2, stretch, -Math.PI / 2],
    [(w - wing) / 2, -d / 2 - stretch, wing, Math.PI],
    [-wing / 2, -d / 2, w - wing, Math.PI],
  ]) {
    frame(x, z, a)
    const n = Math.max(1, Math.floor(width / 2.5))
    for (let i = 0; i < floors; i++) {
      const y = i === 0 ? 1.98 : base + step * (i - 0.48)
      panel(b, 36 + (i % 5), 0, y, 0.03, width * 0.76, 1.61, 0, 0, n)
      b.box(0, y - 0.85, 0.054, width * 0.8, 0.127, 0.18, stone)
    }
  }
  b.parent.copy(parent)
}
