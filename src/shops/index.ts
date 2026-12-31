import * as T from 'three'
import { v } from './mesh'
import { vendor } from './vendor'
import { cart } from './cart'
import { bag, buns, ease, pies, steam, tongs } from './cooking'

export function createStall(kind: 'bun' | 'pie') {
  const bun = kind === 'bun'
  const root = new T.Group(),
    service = new T.Group()
  root.name = bun ? '阿满包子铺' : '巷口夹饼'
  root.add(service)
  const lights = cart(root, bun)
  const person = vendor(service, bun)
  const vapor = steam(service, bun)
  const tool = tongs(service)
  const pack = bag(service)
  const makeBuns = bun ? buns(service) : null
  const makePie = bun ? null : pies(service)
  const tip = v(),
    left = v(),
    right = v()
  function update(
    t: number,
    progress: number,
    spicy: boolean,
    stock: number,
    open: boolean,
    qty: number,
  ) {
    service.visible = lights.visible = open || progress >= 0
    if (!service.visible) return
    const p = progress,
      busy = p >= 0
    vapor(t, bun && p > 0.055 && p < 0.78)
    const hold = pack(p)
    makeBuns?.(p, stock, qty, tip, left, right)
    makePie?.(p, spicy, tip, left, right)
    if (!busy) {
      const rise = 0.031 + 0.028 * Math.sin(t * 2.4)
      left.y += rise
      tip.y += rise
      right.x += 0.043 * Math.sin(t * 1.74)
    }
    tool.position.copy(tip)
    right.lerp(hold, ease(p, 0.802, 0.858))
    person(t, busy, left, right)
  }
  update(0, -1, false, 19, true, 1)
  return { root, update }
}
