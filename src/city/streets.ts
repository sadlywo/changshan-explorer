import * as T from 'three'
import { streetTree as tree } from './canopy'
import { paintStrip, roadside } from './roadFinish'
import { Batch, block } from '../world/batch'
import { light, sign, rng, bulb, canvas } from '../world/materials'
import { local, project, type Network } from './network'
import type { Road } from './types'
import { flag, signalColor } from './intersection'
const lenses = [0, 1].map(() => [0, 1, 2].map(() => new T.MeshBasicMaterial()))
const pool = new T.MeshBasicMaterial({
  map: canvas(128, 128, (g) => {
    const gradient = g.createRadialGradient(64, 64, 1, 64, 64, 64)
    gradient.addColorStop(0, '#ffc8819a')
    gradient.addColorStop(0.44, '#ffbc674b')
    gradient.addColorStop(1, '#ffa94300')
    g.fillStyle = gradient
    g.fillRect(0, 0, 128, 128)
  }),
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
})
export function advanceSignals(t: number, hour: number) {
  pool.visible = hour >= 16
  pool.opacity = hour >= 19.5 ? 0.37 : 0.2
  for (let i = 0; i < 2; i++) {
    const lit = signalColor(t, i)
    lenses[i].forEach((m, j) =>
      m.color.set(j === lit ? ['#ff3424', '#ffbf28', '#2aff92'][j] : '#343737'),
    )
  }
}

const grey = '#505859',
  white = '#e5e1d5',
  solid = '#d7ae4f'
export { tree }
export type Ornament = {
  x: number
  z: number
  a: number
  seed: number
  kind: string
  name: string
  run?: number
  half?: number
  guide?: boolean
}
export function detail(b: Batch, o: Ornament, near: boolean) {
  const { x, z, a, kind: k, seed, name } = o
  b.place(x, 0, z, a)
  if (k === 'tree' || k === 'grove') {
    tree(b, seed, near, k === 'grove', name === '人民路')
    return
  }
  if (!near) return
  if (k === 'surface') {
    roadside(b, o.run!, o.half!, seed, !!o.guide)
  } else if (k === 'light') {
    b.pole(0, 3.93, 0, 0.14, 7.8, grey)
    b.pole(0, 0.75, 0, 0.27, 1.36, grey)
    b.pole(0, 7.92, 0.93, 0.081, 2.15, grey, 1.27)
    b.box(0, 8.26, 2, 0.44, 0.138, 1.06, grey)
    b.box(0, 8.18, 2, 0.396, 0.054, 0.92, light)
    b.panel(0, 8.074, 2, 2.45, 2.45, pool, Math.PI / 2)
    b.panel(0, 8.074, 2, 2.45, 2.45, pool)
    b.ground(0, 0.061, 2, 14, 13, pool)
    if (seed % 3) {
      for (const y of [5.4, 4]) b.box(0.42, y, 0, 0.94, 0.062, 0.065, grey)
      b.box(0.474, 4.7, 0, 0.636, 1.4, 0.055, seed % 2 ? '#a53e2b' : '#055853')
      b.sphere(0.474, 5, 0.04, 0.377, 0.377, 0.064, '#edb35d')
      b.box(0.474, 4.49, 0.04, 0.39, 0.078, 0.076, '#d9ceb1')
      b.box(0.474, 4.32, 0.04, 0.28, 0.047, 0.076, '#d9ceb1')
    }
  } else if (k === 'sign') {
    b.pole(0, 1.67, 0, 0.082, 3.35, grey)
    b.box(0, 3.08, 0, 2.31, 0.78, 0.097, white)
    const mat = sign(name, '#185e80', '#f7f8ed', 3.05, 'bold', '常山  ·  CHANGSHAN')
    for (const j of [-1, 1]) b.panel(0, 3.08, j * 0.051, 2.25, 0.726, mat, j < 0 ? Math.PI : 0)
  } else if (k === 'signal') {
    b.pole(0, 2.71, 0, 0.145, 5.38, grey)
    b.box(0, 5.28, 1.975, 0.138, 0.14, 4.16, grey)
    b.box(0, 5.1, 3.25, 0.32, 0.57, 1.48, '#292f2d')
    for (let i = 0; i < 3; i++) {
      const z = 3.71 - i * 0.46
      b.box(0.157, 5.321, z, 0.23, 0.045, 0.405, '#282c2b')
      b.sphere(0.162, 5.089, z, 0.081, 0.362, 0.362, lenses[Number(name)][i])
    }
    b.box(0, 5.27, 1.91, 0.212, 0.07, 3.8, '#676c69')
    b.pole(0, 0.53, 0, 0.25, 0.83, '#454841')
  } else if (k === 'bin') {
    for (const s of [-1, 1]) {
      b.box(s * 0.23, 0.56, 0, 0.41, 0.84, 0.44, s < 0 ? '#375f55' : '#486978')
      b.box(s * 0.23, 0.863, 0.223, 0.295, 0.149, 0.025, '#1d3031')
      b.box(s * 0.23, 0.59, 0.236, 0.143, 0.119, 0.015, '#c8dbcb')
    }
    b.box(0, 1.044, 0, 0.989, 0.124, 0.56, grey)
  } else if (k === 'scooter') {
    for (const s of [-1, 1]) {
      b.box(s * 0.529, 0.35, 0, 0.45, 0.461, 0.15, '#282828')
      b.sphere(s * 0.529, 0.35, 0, 0.353, 0.353, 0.17, '#adb4ae')
    }
    const c = ['#5e8786', '#b34031', '#8b9391', '#c1ac85'][seed % 4]
    b.box(-0.029, 0.548, 0, 1.28, 0.24, 0.353, c)
    b.box(0.521, 0.759, 0, 0.216, 0.678, 0.41, c, 0.04, 0, 0.18)
    b.box(-0.281, 0.758, 0, 0.716, 0.183, 0.394, '#382e29')
    b.box(0.47, 1.15, 0, 0.123, 0.077, 0.645, grey)
    b.sphere(0.62, 1.032, 0, 0.175, 0.181, 0.284, light)
    b.ao(0, 0, 2.14, 1.19, 0.14)
  }
}
const bay = (x: number, z: number) => Math.round(x * 10) + ':' + Math.round(z * 10)
export function layStreets(net: Network, put: (o: Ornament) => void) {
  const root = new T.Group(),
    b = new Batch(root),
    random = rng(3167)
  const joints = new Map<string, Set<Road>>(),
    nearby = new Set<string>()
  let seed = 1000
  for (const r of net.data.roads)
    if (r.s)
      for (const [x, z] of r.p) {
        const key = bay(x, z)
        if (!joints.has(key)) joints.set(key, new Set())
        joints.get(key)!.add(r)
      }
  const spaced = (x: number, z: number) => {
    const key = Math.round(x / 3) + ',' + Math.round(z / 3)
    if (nearby.has(key)) return false
    nearby.add(key)
    return true
  }
  const setbacks: Record<string, number> = {
    station: 44,
    mall: 23,
    huayan: 18,
    cheng: 11,
    wugu: 10,
    expo: 18,
    library: 26,
    aifei: 24,
    steam: 9.5,
    riverPot: 14.5,
    laneSnack: 13.4,
    ximen: 20,
    longmen: 9,
    eastBites: 7,
    eastStay: 7,
    youxiang: 22,
    citrus: 13,
    dechuan: 13,
    tashanGate: 13,
    tangxi: 10,
    post: 19,
    oldtown: 44,
    corner: 21,
    wenfeng: 12,
  }
  const asset = (x: number, z: number, a: number, kind: string, name = '') => {
    if (!spaced(x, z)) return
    for (const k of [
      'huayan',
      'cheng',
      'wugu',
      'beimen',
      'mall',
      'museum',
      'gym',
      'station',
      'park',
      'wenchang',
      'heritage',
      'pagoda',
      'wenfeng',
      'post',
      'oldtown',
      'corner',
      'tangxi',
      'lize',
      'dechuan',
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
      'tashanGate',
      'expo',
    ]) {
      const q = net.sites[k]
      if (!q) continue
      const clear = setbacks[k] ?? 6
      const dx = x - q.x,
        dz = z - q.z
      if (
        Math.abs(dx * Math.cos(q.a) - dz * Math.sin(q.a)) < clear &&
        Math.abs(dx * Math.sin(q.a) + dz * Math.cos(q.a)) < (k === 'station' ? 55 : 43)
      )
        return
    }
    if (
      Math.hypot(x - net.spawn.bike.x, z - net.spawn.bike.z) < 2.8 ||
      Math.hypot(x - net.spawn.person.x, z - net.spawn.person.z) < 2.75
    )
      return
    if (!net.inside(x, z) || net.drive(x, z)) return
    put({ x, z, a, kind, name, seed: seed++ })
    block(
      x,
      z,
      kind === 'scooter' ? 1.5 : kind === 'bin' ? 0.94 : 0.32,
      kind === 'scooter' ? 0.43 : kind === 'bin' ? 0.46 : 0.33,
      kind === 'scooter' ? 1.12 : kind === 'bin' ? 1.06 : 4,
      a,
    )
    return true
  }
  for (const seg of net.all) {
    const { x, z, a, l, r } = seg
    if (!r.s) continue
    const w = r.w
    const major = w >= 4.5
    const ends = [bay(x, z), bay(x + l * seg.dx, z + l * seg.dz)].map((k) => {
      const arr = Array.from(joints.get(k) || [])
      return arr.some((q) => q !== r && q.w >= 3.6 && (q.n !== r.n || !r.n))
        ? Math.max(...arr.map((q) => q.w))
        : 0
    })
    b.place(x, 0, z, a)
    const lo = ends[0] ? ends[0] + 4.8 : 0,
      hi = l - (ends[1] ? ends[1] + 4.8 : 0)
    if (!r.b && w >= 3.2 && hi - lo > 2) {
      const n = Math.ceil((hi - lo) / 22)
      const length = (hi - lo) / n
      for (let j = 0; j < n; j++) {
        const p = local(x, z, a, lo + (j + 0.5) * length, 0)
        put({
          ...p,
          kind: 'surface',
          name: r.n,
          seed: Math.abs(Math.round(p.x * 3 + p.z * 5)),
          run: length,
          half: w,
          guide: major && r.s > 2.5,
        })
      }
    }
    if (major && hi > lo + 0.35) {
      const length = hi - lo,
        u = lo + length / 2
      if (!r.b) b.box(u, 0.046, 0, length, 0.006, 0.155, paintStrip, 0, 0, 0, solid)
      for (const side of [-1, 1]) {
        b.box(u, 0.047, side * (w - 0.35), length, 0.006, 0.114, paintStrip, 0, 0, 0, white)
        if (r.s > 2.5 && !r.b) b.box(u, 0.124, side * (w + 2.08), length, 0.008, 0.36, '#cba56d')
        if (w >= 5.5 || r.b)
          for (let t = lo; t < hi - 1.25; t += 6)
            b.box(
              t + 0.92,
              0.048,
              side * w * 0.48,
              Math.min(1.84, hi - t),
              0.007,
              0.126,
              paintStrip,
              0,
              0,
              0,
              white,
            )
      }
    }
    if (major && !r.b && l > 13)
      for (const end of [0, 1])
        if (ends[end]) {
          const u = end ? l - ends[end] - 2 : ends[end] + 2,
            side = end ? -1 : 1
          for (let j = 0.65 - w; j < w - 0.3; j += 0.82)
            b.box(u, 0.048, j, 2.93, 0.009, 0.452, paintStrip, 0, 0, 0, '#e2dcd1')
          b.box(u + side * 2.12, 0.048, -side * w * 0.5, 0.21, 0.009, w - 0.35, white)
          const axis = Number(Math.abs(seg.dz) > Math.abs(seg.dx))
          const lamp = local(x, z, a, u - side * 2, -side * (w + 0.79))
          if (asset(lamp.x, lamp.z, a + (side < 0 ? Math.PI : 0), 'signal', String(axis))) {
            const junction = local(x, z, a, end ? l : 0, 0)
            flag(r, junction.x, junction.z, -side * seg.dx, -side * seg.dz, {
              axis,
              line: ends[end] + 4.12,
            })
          }
          const tag = local(x, z, a, u + side * 5.46, side * (w + 0.85))
          if (r.n) asset(tag.x, tag.z, a, 'sign', r.n)
        }
    if (!r.b && r.s >= 2.2) {
      for (const side of [-1, 1]) {
        for (let u = lo + 5.5 + random() * 2; u < hi - 1.55; u += 10 + random() * 3) {
          const q = local(x, z, a, u, side * (w + 0.957))
          if (net.at(q.x, q.z).some((s) => s.r !== r && project(s, q.x, q.z).d < s.r.w + 1.48)) continue
          asset(q.x, q.z, a + (side > 0 ? Math.PI : 0), seed % 4 ? 'tree' : 'light', r.n)
          if (r.s > 3 && !r.b && random() < 0.63) {
            const f = local(x, z, a, u + 4.2, side * (w + 0.965))
            asset(f.x, f.z, a + random() * 0.61 - 0.29, seed % 4 ? 'scooter' : 'bin')
          }
        }
      }
    }
    if (r.b && l > 1.1) {
      b.box(l / 2, -0.5, 0, l + 0.15, 0.84, (w + r.s) * 2, '#938e82')
      for (let u = 12; u < l; u += 28) b.pole(u, -2.87, 0, 1.91, 5.25, '#86837b')
      for (const s of [-1, 1]) {
        const rail = (w + r.s - 0.29) * s
        let from = -1
        for (let u = 0; u <= Math.ceil(l); u++) {
          const p = local(x, z, a, u, rail)
          const blocked =
            u >= l ||
            net.at(p.x, p.z).some((g) => {
              if (g.r === r || project(g, p.x, p.z).d >= g.r.w + 1.25) return false
              // Also leave gaps for paths sharing a junction at the bridgehead.
              // A trail underneath the span must not open a gap in the middle.
              return (
                g.r.s > 0 ||
                (Math.min(u, l - u) < 12 &&
                  g.r.p.some(
                    ([px, pz]) =>
                      (px === x && pz === z) ||
                      (Math.abs(px - x - seg.dx * l) < 0.01 && Math.abs(pz - z - seg.dz * l) < 0.01),
                  ))
              )
            })
          if (!blocked && from < 0) from = u
          if (!blocked || from < 0) continue
          const length = Math.min(l, u) - from,
            mid = from + length / 2,
            m = local(x, z, a, mid, rail)
          b.box(mid, 0.326, rail, length, 0.43, 0.39, '#c3beae')
          b.box(mid, 1.225, rail, length, 0.115, 0.133, '#60716e')
          b.box(mid, 0.765, rail, length, 0.082, 0.109, white)
          for (let h = from + 0.1; h < u; h += 2.48)
            b.box(h, 0.837, rail, 0.125, 0.76, 0.165, '#81918d')
          block(m.x, m.z, length, 0.26, 1.3, a)
          from = -1
        }
      }
    }
  }
  // Two parallel decks of the low-pylon cable-stayed Changshan bridge.
  const main = net.data.roads.filter((r) => r.n === '常山大桥')
  if (main.length >= 2) {
    const [p, q] = main[0].p
    const a = -Math.atan2(q[1] - p[1], q[0] - p[0])
    const center = local(p[0], p[1], a, 0, -6.5)
    b.place(center.x, 0, center.z, a)
    const warm = bulb('#ffb45d'),
      cool = bulb('#77cdd2')
    for (const s of [-1, 1]) {
      b.box(143, -0.34, s * 14.52, 285, 0.17, 0.18, cool)
      for (let x = 2; x < 284; x += 3.55) b.box(x, 0.76, s * 14.22, 0.22, 0.22, 0.16, warm)
    }
    for (const u of [82, 203]) {
      b.box(u, 12.8, 0, 4.3, 25.6, 2.6, '#dcdacf')
      b.box(u, 14, 0, 2.5, 23.6, 2.74, '#786a58')
      b.box(u, 26, 0, 4.8, 0.775, 2.9, '#ece2cc')
      for (const s of [-1, 1]) {
        b.box(u, 26.395, s * 1.356, 4.81, 0.131, 0.172, warm)
        for (const j of [-1, 1]) b.box(u + j * 1.88, 13.05, s * 1.349, 0.138, 25.04, 0.135, warm)
      }
      b.box(u, 26.56, 0, 0.54, 0.42, 0.55, light)
      b.box(u, -2.36, 0, 10, 4.38, 29, '#8b8981')
      block(
        ...([
          local(center.x, center.z, a, u, 0).x,
          local(center.x, center.z, a, u, 0).z,
          4.3,
          2.6,
          26,
          a,
        ] as const),
      )
      for (let j = 0; j < 10; j++)
        for (const s of [-1, 1]) {
          const reach = 17 + j * 4.27,
            top = 13.3 + j * 1.204
          b.pole(
            u + s * reach * 0.5,
            top * 0.5 + 0.24,
            0,
            0.142,
            Math.hypot(reach, top - 0.48),
            '#bc5e42',
            0,
            s * Math.atan2(reach, top - 0.48),
          )
        }
    }
    b.box(143, 0.275, 0, 285, 0.58, 1.34, '#cbc6b7')
    for (let i = 8; i < 284; i += 24)
      for (const s of [-1, 1]) {
        b.pole(i, 4.45, s * 13.68, 0.17, 8.9, grey)
        b.box(i, 8.9, s * 12.83, 0.16, 0.14, 1.88, grey)
        b.box(i, 8.771, s * 12.02, 0.49, 0.117, 1.08, light)
      }
    b.panel(4, 4.61, -12.3, 4.05, 0.99, sign('常山大桥', '#206585'), -Math.PI / 2)
    b.pole(4, 2.24, -12.3, 0.13, 4.41, grey)
  }
  b.finish()
  return root
}
