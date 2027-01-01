import * as T from 'three'
import { Batch, barriers, block } from '../world/batch'
import { rng, canvas } from '../world/materials'
import { landscape } from './landscape'
import { counter } from './breakfast'
import { terrain } from './terrain'
import { detail, layStreets, type Ornament } from './streets'
import { landmarks } from './landmarks'
import { stationScene } from './rail'
import { scenicBanks } from './banks'
import { facade } from './facade'
import { local, type Network } from './network'
import type { Lot } from './types'
function pagoda(b: Batch) {
  const clay = '#682b1b',
    white = '#ebdbbd',
    tile = '#39413f'
  b.box(0, 0.27, 0, 15, 0.32, 15, '#ada893')
  for (let i = 0; i < 7; i++) {
    const y = 0.44 + i * 3.86,
      r = 4.63 - 0.32 * i
    for (let side = 0; side < 6; side++) {
      const t = (side * Math.PI) / 3,
        c = Math.cos(t),
        s = Math.sin(t)
      const wall = (
        x: number,
        z: number,
        h: number,
        w: number,
        ht: number,
        d: number,
        col: string | T.Material,
        rx = 0,
      ) => {
        b.box(c * x + s * z, y + h, c * z - s * x, w, ht, d, col, rx, t)
      }
      wall(0, r * 0.5, 1.95, r * 1.153, 3.89, r, white)
      wall(0, r + 0.054, 1.8, r * 0.285, 2.02, 0.102, clay)
      wall(0, r + 0.126, 1.8, r * 0.219, 1.78, 0.064, '#332c27')
      for (const u of [-1, 1]) wall(r * 0.502 * u, r + 0.021, 1.86, 0.17, 3.74, 0.18, clay)
      wall(0, r + 0.11, 2.73, r * 1.21, 0.174, 0.69, clay)
      wall(0, r + 0.18, 3.397, r * 1.21 + 1.13, 0.213, 2.65, tile, 0.38)
      for (let j = -4; j <= 4; j++)
        wall(j * (r * 0.129 + 0.11), r + 0.21, 3.48, 0.067, 0.118, 2.73, '#5a5b4e', 0.38)
      wall(0, r + 0.7, 0.15, r * 0.88 + 0.58, 0.23, 1.46, clay)
      for (let j = -3; j <= 3; j++) wall(j * r * 0.194, r + 1.22, 0.51, 0.078, 0.75, 0.072, clay)
      wall(0, r + 1.22, 0.89, r * 1.21 + 0.69, 0.105, 0.11, clay)
    }
  }
  b.pole(0, 27.8, 0, 0.31, 3.4, '#695039')
  for (let j = 0; j < 7; j++) b.pole(0, 27 + j * 0.301, 0, 1.2 - 0.127 * j, 0.237, '#937240')
  b.sphere(0, 29.26, 0, 0.44, 0.7, 0.44, '#b28539')
}
function features(net: Network, town: T.Group) {
  for (const [id, x, z, a, w, d] of net.data.places) {
    const obj = new T.Group(),
      b = new Batch(obj)
    b.place(x, 0, z, a)
    const lm = landmarks[id]
    if (id === 'station') stationScene(town, x, z, a)
    if (lm) lm.build(b)
    else if (id === 'pagoda') pagoda(b)
    else counter(b, id === 'bun')
    const collisions =
      lm?.boxes ||
      (id === 'pagoda'
        ? [[0, 0, 11, 11, 31]]
        : [
            [0, -4.16, 7.57, 7.96, 12.9],
            [0, 0.08, 3.02, 1.05, 2.5],
          ])
    for (const [u, v, c, e, h] of collisions) {
      const p = local(x, z, a, u, v)
      block(p.x, p.z, c, e, h, a)
    }
    b.finish()
    town.add(obj)
  }
}
function middleWalls() {
  const map = canvas(256, 256, (g) => {
    const r = rng(167)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++) {
        const x = i * 64,
          y = j * 51.2
        g.fillStyle = r() < 0.5 ? '#e8e5dd' : '#f8f5f0'
        g.fillRect(x, y, 65, 52)
        g.fillStyle = '#a29e95'
        g.fillRect(x, y, 64, 4)
        g.fillStyle = r() < 0.12 ? '#989884' : '#464e51'
        g.fillRect(x + 8, y + 11, 46, 29)
        g.fillStyle = '#7a8588'
        g.fillRect(x + 9, y + 13, 44, 8)
        g.fillStyle = '#c2c2bc'
        g.fillRect(x + 29, y + 11, 3, 29)
        g.fillStyle = '#877c6d'
        g.fillRect(x + 5, y + 41, 55, 3)
      }
  })
  return new T.MeshLambertMaterial({ map })
}
type Piece = {
  x: number
  z: number
  props: Ornament[]
  lots: { l: Lot; i: number }[]
  low?: T.Group
  hi?: T.Group
}
const size = 92
export function buildWorld(net: Network) {
  const town = new T.Group(),
    updateWater = terrain(town, net.data)
  const middle = middleWalls()
  const chunks = new Map<number, Piece>()
  const index = (x: number, z: number) => Math.floor(x / size) * 10000 + Math.floor(z / size)
  function chunk(x: number, z: number) {
    const k = index(x, z)
    if (!chunks.has(k))
      chunks.set(k, {
        x: (Math.floor(x / size) + 0.5) * size,
        z: (Math.floor(z / size) + 0.5) * size,
        props: [],
        lots: [],
      })
    return chunks.get(k)!
  }
  const markings = layStreets(net, (o) => chunk(o.x, o.z).props.push(o))
  town.add(markings)
  features(net, town)
  net.data.buildings.forEach((l, i) => {
    const [x, z, a, w, d, h] = l
    block(x, z, w, d, h, a)
    chunk(x, z).lots.push({ l, i })
  })
  const map = new Map<number, typeof barriers>()
  function register(from: number) {
    for (const f of barriers.slice(from)) {
      const rad = Math.hypot(f.w, f.d) * 0.5 + 1
      for (let i = Math.floor((f.x - rad) / 20); i <= Math.floor((f.x + rad) / 20); i++)
        for (let j = Math.floor((f.z - rad) / 20); j <= Math.floor((f.z + rad) / 20); j++) {
          const key = i * 10000 + j
          if (!map.has(key)) map.set(key, [])
          map.get(key)!.push(f)
        }
    }
  }
  register(0)
  const allowed = (x: number, z: number, margin = 0.31) => {
    if (!net.inside(x, z)) return false
    for (const q of map.get(Math.floor(x / 20) * 10000 + Math.floor(z / 20)) || []) {
      const c = Math.cos(q.angle),
        s = Math.sin(q.angle)
      if (
        Math.abs((x - q.x) * c - (z - q.z) * s) < q.w * 0.5 + margin &&
        Math.abs((x - q.x) * s + (z - q.z) * c) < q.d * 0.5 + margin
      )
        return false
    }
    return true
  }
  const count = barriers.length
  scenicBanks(town, net, allowed)
  register(count)
  const hi = barriers.length
  const woods = landscape(net, town, allowed, (o) => chunk(o.x, o.z).props.push(o))
  register(hi)
  // Continuous planted banks and groves. These trees only decorate unoccupied land.
  const random = rng(226)
  for (const ring of net.data.banks)
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, t] = ring[(i + 1) % ring.length],
        len = Math.hypot(x - u, z - t)
      for (let j = 3; j < len; j += 9 + random() * 5)
        for (const side of [1, -1]) {
          const px = x + ((u - x) * j) / len + ((t - z) * side * 4) / len,
            pz = z + ((t - z) * j) / len - ((u - x) * side * 4) / len
          const m = net.nearest(px, pz)
          if (m && m.d > m.seg.r.w + m.seg.r.s + 1.5 && allowed(px, pz, 1.5) && !net.wet(px, pz))
            chunk(px, pz).props.push({
              x: px,
              z: pz,
              a: 0,
              kind: 'grove',
              seed: Math.floor(random() * 100000),
              name: '',
            })
        }
    }
  for (const s of net.all) {
    if (s.r.b) continue
    for (let u = 1; u < s.l; u += 7 + random() * 8)
      for (const side of [-1, 1]) {
        const p = local(s.x, s.z, s.a, u, side * (s.r.w + s.r.s + 3.8 + random() * 15))
        // Keep approaches to public buildings and the park clear of extra trees.
        if (
          ['park', 'station', 'museum', 'beimen'].some((key) => {
            const place = net.sites[key]
            const dx = p.x - place.x,
              dz = p.z - place.z
            const side = dx * Math.cos(place.a) - dz * Math.sin(place.a)
            const forward = dx * Math.sin(place.a) + dz * Math.cos(place.a)
            return Math.abs(side) < (key === 'park' ? 16 : 24) && forward > -18 && forward < 45
          })
        )
          continue
        const m = net.nearest(p.x, p.z)
        if (!m || m.d < m.seg.r.w + m.seg.r.s + 1 || !allowed(p.x, p.z, 1.72)) continue
        chunk(p.x, p.z).props.push({
          ...p,
          kind: 'grove',
          seed: Math.floor(random() * 100000),
          name: '',
        })
      }
  }
  function make(c: Piece, hi: boolean) {
    const obj = new T.Group(),
      b = new Batch(obj)
    for (const { l, i } of c.lots) {
      const [x, z, a, w, d, h, style, name] = l
      b.place(x, 0, z, a)
      if (hi) {
        facade(b, style, w, d, h, 8171 + 197 * i, name)
        b.ao(0, 0, w * 1.68, d * 1.83, 0.13)
        b.box(0, 0.058, 0, w + 0.28, 0.117, d + 1.16, '#898479')
      } else {
        const col = ['#e7dcc7', '#d7c5b3', '#d5d1c8', '#beb8af', '#b09c89'][i % 5]
        const levels = style === 'modern' ? Math.max(1, Math.round(h / 16)) : 1
        for (let k = 0; k < levels; k++)
          b.box(0, ((k + 0.5) * h) / levels, 0, w, h / levels, d, middle, 0, 0, 0, col)
        const pitch = style === 'old' ? 0.395 : style === 'house' ? 0.298 : 0
        if (pitch) {
          for (const s of [-1, 1])
            b.box(
              0,
              h + 0.115,
              d * 0.25 * s,
              w + 0.44,
              0.32,
              (d * 0.5) / Math.cos(pitch) + 0.27,
              style === 'old' ? '#393d39' : i % 3 ? '#665c53' : '#925f45',
              s * pitch,
            )
          b.box(0, h + d * 0.25 * Math.tan(pitch) + 0.2, 0, w + 0.54, 0.21, 0.22, '#3b3832')
        } else {
          b.box(0, h, 0, w + 0.337, 0.46, d + 0.394, '#787771')
          b.box(w * 0.14, h + 0.71, 0, w * 0.36, 1.45, d * 0.337, col)
          if (style === 'modern')
            for (const side of [-1, 1]) {
              b.box(side * w * 0.336, h * 0.5, d * 0.504, w * 0.076, h + 0.36, 0.61, '#cdbea4')
              b.box(side * w * 0.22, h * 0.5, d * 0.508, w * 0.132, h + 0.61, 0.21, '#706762')
            }
        }
        if (style === 'shop')
          b.box(0, 3.435, d * 0.5, w, 1.05, 0.58, ['#893c34', '#36594c', '#a98454', '#393d3c'][i % 4])
      }
    }
    for (const prop of c.props) detail(b, prop, hi)
    b.finish()
    town.add(obj)
    if (!hi) for (const child of obj.children) child.castShadow = false
    return obj
  }
  const live = new Set<Piece>()
  function unload(c: Piece, key: 'hi' | 'low') {
    const g = c[key]
    if (g) {
      town.remove(g)
      for (const mesh of g.children) (mesh as T.InstancedMesh).dispose()
      c[key] = undefined
    }
  }
  let px = Infinity,
    pz = Infinity,
    oldBird = false
  const groups = [...markings.children, ...woods, ...(town.userData.bankMeshes || [])].map((o) => {
    const mesh = o as T.InstancedMesh
    return [mesh, mesh.boundingSphere!, mesh.parent === woods[0]?.parent] as const
  })
  function sync(x: number, z: number, bird = false) {
    if ((px - x) ** 2 + (pz - z) ** 2 < 7 ** 2 && bird === oldBird) return
    px = x
    pz = z
    oldBird = bird
    for (const [mesh, s, forest] of groups)
      mesh.visible =
        (s.center.x - x) ** 2 + (s.center.z - z) ** 2 <
        (s.radius + (bird ? 895 : forest ? 807 : 342)) ** 2
    const radius = bird ? 920 : 535
    for (const c of live) {
      const d = Math.hypot(c.x - x, c.z - z)
      if (d > radius + 42) {
        unload(c, 'hi')
        unload(c, 'low')
        live.delete(c)
      }
    }
    const n = Math.ceil(radius / size)
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const c = chunks.get(index(x, z) + 10000 * i + j)
        if (!c) continue
        const dist = Math.hypot(x - c.x, z - c.z)
        if (dist > radius) continue
        live.add(c)
        const high = dist < (bird ? 94 : 153) + (c.hi ? 18 : 0)
        if (high && !c.hi) c.hi = make(c, true)
        if (!high && !c.low) c.low = make(c, false)
        if (!high && c.hi) unload(c, 'hi')
        if (c.low) c.low.visible = !high
      }
  }
  return {
    town,
    allowed,
    sync,
    updateWater,
    stats: () => ({
      tiles: live.size,
      high: [...live].filter((c) => !!c.hi).length,
      buildings: net.data.buildings.length,
      obstacles: barriers.length,
    }),
  }
}
