import { steamVents } from './steamVents'
import * as T from 'three'
import { Batch, barriers, block } from '../world/batch'
import { rng, canvas } from '../world/materials'
import { landscape } from './landscape'
import { counter } from './breakfast'
import { terrain } from './terrain'
import { interiorLights } from './indoorLight'
import { shopLife } from './shopLife'
import { hallStaff } from './stationLife'
import { updateLanding } from './bankLife'
import { updateBaima } from './baimaLife'
import { advanceSignals, detail, layStreets, type Ornament } from './streets'
import { landmarks } from './landmarks'
import { stationScene } from './rail'
import { stationApron } from './stationApron'
import { scenicBanks } from './banks'

import { dajieYards, yardBody } from './dajieYards'
import { cornerBody, cornerHouse } from './dajieCorner'
import { squareEdge } from './squareEdge'
import { dressCore } from './coreStreet'
import { oldFront } from './oldFronts'
import { updateFountain } from './wenfengWater'
import { buildPost, postBoxes } from './postOffice'
import { facade, shopLights } from './facade'
import { local, type Network } from './network'
import type { Lot } from './types'
import { pagoda } from './pagoda'
import { oldShopBody } from './oldInteriors'
function features(net: Network, town: T.Group) {
  let clock: ((hour: number) => void) | undefined
  for (const [id, x, z, a, w, d] of net.data.places) {
    const obj = new T.Group(),
      b = new Batch(obj)
    b.place(x, net.elevation(id), z, a)
    const lm = landmarks[id]
    if (id === 'station') stationScene(town, x, z, a)
    if (id === 'station' && net.data.edition === 'illustration') stationApron(b)
    if (id === 'post') clock = buildPost(b)
    else if (lm) lm.build(b)
    else if (id === 'pagoda') pagoda(b)
    else counter(b, id === 'bun')
    const collisions =
      (id === 'post' ? postBoxes : lm?.boxes) ||
      (id === 'pagoda'
        ? [[0, 0, 5.75, 5.0, 30]]
        : [
            [0, -4.16, 7.57, 7.96, 12.9],
            [0, 0.08, 3.02, 1.05, 2.5],
          ])
    for (const [u, v, c, e, h] of collisions) {
      const p = local(x, z, a, u, v)
      block(p.x, p.z, c, e, h, a)
    }
    for (const [u, v, c, e, h, yaw] of lm?.rotated || []) {
      const p = local(x, z, a, u, v)
      block(p.x, p.z, c, e, h, a + yaw)
    }
    b.finish()
    if (net.extraStops.has(id)) {
      const lod = new T.LOD()
      lod.position.set(x, 0, z)
      obj.position.copy(lod.position).negate()
      lod.addLevel(obj, 0).addLevel(new T.Group(), id === 'expo' ? 720 : 465, 0.07)
      town.add(lod)
    } else town.add(obj)
  }
  return clock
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
  const lamps: T.Vector3[] = []
  const bulbs = [0, 1].map(() => {
    const glow = new T.PointLight(0xffda9a, 0, 14, 2)
    town.add(glow)
    return glow
  })
  const markings = layStreets(net, (o) => {
    chunk(o.x, o.z).props.push(o)
    if (o.kind === 'light') {
      const p = local(o.x, o.z, o.a, 0, 2)
      lamps.push(new T.Vector3(p.x, 7.69, p.z))
    }
  })
  town.add(markings)
  const clock = features(net, town)
  const vents = steamVents(town, net)
  const hallLife = hallStaff(town, net.sites)
  const merchants = shopLife(town, net)
  const insideLight = interiorLights(town, net)
  if (net.data.edition === 'illustration') dressCore(town, net)
  net.data.buildings.forEach((l, i) => {
    const [x, z] = l
    const slot = net.fronts.get(l)
    if (net.dajie.has(l)) yardBody(l)
    if (net.dajie.get(l)?.round) cornerBody(l)
    else if (slot === undefined) block(x, z, l[3], l[4], l[5], l[2])
    else oldShopBody(l, slot)
    chunk(x, z).lots.push({ l, i: net.facadeIds[i] })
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
          [
            'park',
            'station',
            'mall',
            'museum',
            'beimen',
            'pagoda',
            'heritage',
            'wenchang',
            'oldtown',
            'post',
            'wenfeng',
            'cheng',
            'huayan',
            'wugu',
            'corner',
            'tangxi',
            'lize',
            'dechuan',
            'sedan',
            'library',
            'aifei',
            'eastBites',
            'eastStay',
            'ximen',
            'longmen',
            'steam',
            'riverPot',
            'laneSnack',
            'youxiang',
            'dazhong',
            'donglu',
            'citrus',
            'expo',
          ].some((key) => {
            const place = net.sites[key]
            if (!place) return false
            const dx = p.x - place.x,
              dz = p.z - place.z
            const side = dx * Math.cos(place.a) - dz * Math.sin(place.a)
            const forward = dx * Math.sin(place.a) + dz * Math.cos(place.a)
            if (key === 'youxiang') return Math.abs(side) < 22 && Math.abs(forward) < 22
            if (key === 'steam' || key === 'riverPot' || key === 'laneSnack')
              return Math.abs(side) < (key === 'steam' ? 9.5 : 14.5) && Math.abs(forward) < 9.5
            if (key === 'ximen' || key === 'longmen')
              return Math.abs(side) < (key === 'ximen' ? 19.6 : 8.6) && Math.abs(forward) < 9
            if (key === 'eastStay' || key === 'eastBites')
              return Math.abs(side) < 6.2 && Math.abs(forward) < 10
            if (key === 'dazhong' || key === 'donglu')
              return Math.abs(side) < 6.2 && Math.abs(forward) < 8.2
            if (key === 'aifei') return Math.abs(side) < 27 && Math.abs(forward) < 10
            if (key === 'mall') return Math.abs(side) < 24 && Math.abs(forward) < 19
            if (key === 'tangxi') return Math.abs(side) < 17 && Math.abs(forward) < 42
            if (key === 'station') return Math.abs(side) < 45 && forward > -18 && forward < 52
            if (key === 'huayan') return Math.abs(side) < 34 && Math.abs(forward) < 48
            if (key === 'expo') return Math.abs(side) < 94 && Math.abs(forward) < 98
            if (key === 'library') return Math.abs(side) < 31 && Math.abs(forward) < 42
            if (key === 'pagoda' && net.sites.tashanGate)
              return Math.abs(side) < 51 && Math.abs(forward) < 62
            if (key === 'wenfeng') return Math.abs(side) < 34 && Math.abs(forward) < 45
            if (key === 'wenchang') return Math.abs(side) < 35 && Math.abs(forward) < 44
            if (key === 'pagoda') return Math.abs(side) < 13 && Math.abs(forward) < 36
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
      const [x, z, a, w, d, height, style, name] = l
      const h = !hi && net.dajie.has(l) ? height - (style === 'house' ? d * 0.199 : 1.319) : height
      b.place(x, 0, z, a)
      const profile = net.dajie.get(l)
      if (profile) dajieYards(b, l, hi)
      if (profile?.round) {
        cornerHouse(b, l, profile, hi)
        if (hi) b.ao(0, 0, w * 1.68, d * 1.83, 0.15)
        continue
      }
      if (hi) {
        const slot = net.fronts.get(l)
        if (l[8] === 19 || l[8] === 20) squareEdge(b, w, d, h, l[8] === 19)
        else if (slot !== undefined) oldFront(b, w, d, h, 8171 + 197 * i, name, slot)
        else facade(b, style, w, d, h, 8171 + 197 * i, name, profile)
        b.ao(0, 0, w * 1.68, d * 1.83, 0.13)
        if (slot !== 8) b.box(0, 0.058, 0, w + 0.28, 0.117, d + 1.16, '#898479')
      } else {
        const col = profile?.tint ?? ['#e7dcc7', '#d7c5b3', '#d5d1c8', '#beb8af', '#b09c89'][i % 5]
        const levels = style === 'modern' ? Math.max(1, Math.round(h / 16)) : 1
        for (let k = 0; k < levels; k++)
          b.box(0, ((k + 0.5) * h) / levels, 0, w, h / levels, d, middle, 0, 0, 0, col)
        const pitch = profile
          ? profile.roof === 'pitched'
            ? Math.atan(0.398)
            : 0
          : style === 'old'
            ? 0.395
            : style === 'house'
              ? 0.298
              : 0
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
    insideLight(x, z)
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
    animate(t: number, dusk: boolean, hour: number, rain: boolean) {
      for (let i = 0; i < bulbs.length; i++) {
        const glow = bulbs[i]
        glow.intensity = 0
        if (!dusk) continue
        let distance = 32 ** 2
        for (const lamp of lamps) {
          const d = (px - lamp.x) ** 2 + (pz - lamp.z) ** 2
          if (d < distance && (!i || !bulbs[0].position.equals(lamp))) {
            distance = d
            glow.position.copy(lamp)
          }
        }
        glow.intensity =
          (hour > 19 ? 115 : 66) * (1 - T.MathUtils.smoothstep(distance, 18 ** 2, 32 ** 2))
      }
      clock?.(hour)
      vents(t, px, pz)
      updateBaima(t, !rain && hour < 19.5)
      updateLanding(t)
      hallLife(t, px, pz)
      merchants(px, pz, t)
      advanceSignals(t, hour)
      shopLights(hour)
      updateWater(t, dusk)
      updateFountain(t, dusk)
    },
    stats: () => ({
      tiles: live.size,
      high: [...live].filter((c) => !!c.hi).length,
      buildings: net.data.buildings.length,
      obstacles: barriers.length,
    }),
  }
}
