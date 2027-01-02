import { graphFor, usable, type Edge } from './trafficGraph.ts'
import { local, type Network } from './network.ts'
import type { Pose } from '../save/game'

type Point = { x: number; z: number }
const clamp = (x: number, l: number, h: number) => Math.min(h, Math.max(l, x))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const dot = (a: Edge, b: Edge) => a.dx * b.dx + a.dz * b.dz
// Search by directed lane, so the first turn out of a stop and the final
// approach must both be driveable. Crossing lines do not imply a junction.
function path(start: Edge, end: Edge) {
  const prev = new Map<Edge, Edge>(),
    cost = new Map([[start, 0]])
  const pending = new Map([[start, 0]])
  while (pending.size) {
    let cur = start,
      best = Infinity
    for (const [node, score] of pending)
      if (score < best) {
        best = score
        cur = node
      }
    if (cur === end) {
      const leg = []
      while (cur !== start) {
        cur = prev.get(cur)!
        leg.push(cur)
      }
      return leg.reverse()
    }
    pending.delete(cur)
    for (const next of cur.next) {
      const turn = dot(cur, next)
      if (!usable(next, 'car') || turn < -0.75 || (next.road.w < 3 && cur.len < 7 && turn < 0.25))
        continue
      const c =
        cost.get(cur)! +
        cur.len * (cur.road.w >= 4.5 ? 1 : cur.road.w >= 3.2 ? 1.13 : 1.85) +
        29 * (1 - turn)
      if (c >= (cost.get(next) ?? Infinity)) continue
      cost.set(next, c)
      prev.set(next, cur)
      pending.set(next, c + distance(next, end))
    }
  }
  throw new Error('未接通 ' + start.road.n + ' → ' + end.road.n)
}
export function lines(net: Network) {
  const demo = net.data.edition === 'illustration'
  const graph = graphFor(net.data.roads)
  function at(id: string, name: string, street: string, x: number, z = 0) {
    const p = net.sites[id]
    const candidates = graph.edges
      .flatMap((e) => [e, e.back])
      .filter(
        (e) => e.road.n === street && usable(e, 'car') && e.len >= 34 && e.dx * x + e.dz * z > 0.25,
      )
    const score = (e: Edge) => distance(p, point(e, along(e, p)))
    const e = candidates.sort((a, b) => score(a) - score(b))[0]
    if (!e) throw Error('未找到站位 ' + name)
    return { id, name, e, p }
  }
  const wen = demo ? '文峰东路' : '文峰西路'
  const old = [
    at('park', '白马公园', '白马路', -1),
    at('oldtown', '红旗街', '红旗街', -1),
    at('beimen', '北门老街', '大街', -1),
    ...(demo ? [at('post', '邮政钟楼', wen, 1)] : []),
    at('tashanGate', '塔山公园', wen, 1),
    ...(demo ? [] : [at('citrus', '柑橘市场', wen, 1)]),
    at('pie', '白马路东', '白马路', -1),
  ]
  const rail = [
    at('park', '白马公园', '白马路', 1),
    at('gym', '紫港体育馆', demo ? '柚花路' : '文教东路', 1),
    at('mall', '东方广场', demo ? '柚花路' : '外港大道', 1, -1),
    at('station', '常山站', demo ? '站前路' : '', -1),
    at('pavilion', '滨江路', '滨江路', -1),
  ]
  // The two editions place the inn and restaurant on different sides of
  // the avenue. Choose the direction that puts each door on the pavement.
  const shop = (id: string, name: string, street: string) => {
    const p = net.sites[id]
    return at(id, name, street, -Math.cos(p.a), Math.sin(p.a))
  }
  const west = shop('ximen', '西门大街', '大街')
  const bites = shop('eastBites', '晴记小馆', '文峰东路')
  const inn = shop('eastStay', '文峰东路旅店', '文峰东路')
  const market = demo ? [old[0], old[2], west, bites, inn] : [rail[0], inn, bites, old[2], west]
  // On the illustrated grid give the B2 turn from 星月巷 some space.
  // Travel one street south of B1 and rejoin west of the junction.
  const via = demo
    ? graph.edges
        .flatMap((e) => [e, e.back])
        .find((e) => e.road.n === '人民路' && e.dx < -0.9 && e.x > -355.5 && e.x < -354.5)
    : undefined
  return [old, rail, market].map((list, k) => ({
    no: ['B1', 'B2', 'B3'][k],
    name: ['老城环线', '跨江专线', '老街专线'][k],
    color: ['#127469', '#1d5588', '#a74828'][k],
    legs: list.map((s, i) => {
      const end = list[(i + 1) % list.length].e
      return {
        ...s,
        edges: k === 2 && !i && via ? path(s.e, via).concat(path(via, end)) : path(s.e, end),
      }
    }),
  }))
}
const along = (e: Edge, p: Point) => clamp((p.x - e.x) * e.dx + (p.z - e.z) * e.dz, 16, e.len - 16)
const point = (e: Edge, u: number, v = 0) => local(e.x, e.z, -Math.atan2(e.dz, e.dx), u, v)

export type Platform = { id: string; name: string; pos: Pose; at: number }
type Node = Point & { at: number; limit: number; stop?: Platform; axis?: number }
export type Route = ReturnType<typeof trace>
export function trace(
  net: Network,
  line: ReturnType<typeof lines>[number],
  clear: (x: number, z: number, r: number) => boolean = () => true,
) {
  const knots: Node[] = [],
    stops: Platform[] = []
  const put = (p: Point, limit = 11.8, axis?: number, stop?: Platform) => {
    const prev = knots.at(-1),
      span = prev ? distance(p, prev) : 0
    if (prev && span < 0.001 && !stop && axis === undefined) return
    const at = (prev?.at || 0) + span
    if (stop) {
      stop.at = at
      stops.push(stop)
    }
    knots.push({ ...p, at, limit, axis, stop })
  }
  const mix = (a: Point, b: Point, w: number) => ({
    x: a.x + (b.x - a.x) * w,
    z: a.z + (b.z - a.z) * w,
  })
  const curve = (a: Point, c: Point, b: Point, limit: number) => {
    put(a, limit)
    for (let j = 1; j <= 10; j++) {
      const t = j / 10
      put(mix(mix(a, c, t), mix(c, b, t), t), limit)
    }
  }
  const lane = (e: Edge) => Math.min(e.road.w * 0.41, e.road.w - 1.31)
  const edges = line.legs.flatMap((l) => l.edges)
  const begin = new Map(line.legs.map((l) => [l.e, l]))
  for (let i = 0; i < edges.length; i++) {
    let e = edges[i]
    const leg = begin.get(e)
    if (leg) {
      begin.delete(e)
      const { id, name, p } = leg
      if (id === 'station') {
        const dock = (u: number, v: number) => local(p.x, p.z, p.a, u, v)
        const demo = net.data.edition === 'illustration'
        if (demo) {
          curve(dock(45, 55.6), dock(38.2, 55.6), dock(38.2, 48.8), 4.5)
          curve(dock(38.2, 34.6), dock(38.2, 28.1), dock(31.7, 28.1), 4)
        } else {
          curve(dock(54, 32.8), dock(46, 32.8), dock(38.2, 29.1), 5)
          curve(dock(38.2, 29.1), dock(36, 28.1), dock(30, 28.1), 4)
          while (Math.hypot(e.back.x - p.x, e.back.z - p.z) < 47) e = edges[++i]
        }
        put(dock(11, 28.1), 4.8)
        curve(dock(6, 28.1), dock(-2, 28.1), dock(-10, 25.81), 4)
        const pos = dock(-20.2, 22.08)
        pos.a += Math.PI
        put(dock(-17.62, 25.81), 4, undefined, { id, name, pos, at: 0 })
        if (demo) {
          curve(dock(-31.3, 25.81), dock(-38.2, 25.81), dock(-38.2, 32.71), 4)
          curve(dock(-38.2, 49.1), dock(-38.2, 55.6), dock(-44.7, 55.6), 4.5)
        } else curve(dock(-30, 25.81), dock(-38, 25.81), dock(-50, 33), 4)
      } else {
        const w = e.road.w
        // Keep the entire shelter and the boarding radius off the walking
        // axes of the post box, studio, food stall and hill entrance.
        const shift =
          line.no === 'B3'
            ? id === 'park'
              ? 26
              : id === 'beimen'
                ? net.data.edition === 'illustration'
                  ? -21
                  : 17
                : id === 'eastStay' || id === 'ximen'
                  ? -15
                  : 11
            : id === 'post' || id === 'tashanGate'
              ? 22
              : id === 'oldtown' || id === 'pie'
                ? -24
                : 0
        const aim = id === 'park' ? local(0, 0, net.sites.bun.a, -101, 0) : p
        const initial = clamp(along(e, aim) + shift, 16, e.len - 16)
        let u = initial
        for (let k = 0; k < 60; k++) {
          const j = initial + Math.ceil(k / 2) * (k % 2 ? -1 : 1)
          if (
            line.no === 'B3' &&
            (id === 'park' || id === 'beimen') &&
            Math.abs(j - along(e, aim)) < 14
          )
            continue
          if (j < 15 || j > e.len - 16 || (shift && Math.abs(j + 3 - along(e, p)) < 12)) continue
          const a = point(e, j + 2.54, w + 1.1),
            b = point(e, j + 4.3, w + 0.79)
          if (clear(a.x, a.z, 0.69) && clear(b.x, b.z, 0.52) && net.inside(a.x, a.z)) {
            u = j
            break
          }
        }
        const curb = w - 1.46
        put(point(e, u - 7, (lane(e) + curb) * 0.5), 6)
        put(point(e, u, curb), 5, undefined, { id, name, at: 0, pos: point(e, u + 2.54, w + 1.1) })
        put(point(e, u + 6, curb - 0.13), 5)
      }
    }
    const next = edges[(i + 1) % edges.length],
      angle = dot(e, next)
    const sharp = e.dx * next.dz - e.dz * next.dx
    const narrow = Math.min(e.road.w, next.road.w) < 3.3
    const arc = sharp > 0.44 && !narrow && angle < 0.8
    const tangent = Math.sqrt((1 - angle) / Math.max(0.001, 1 + angle))
    const turn = Math.min(
      arc ? Math.min(11.6, 5.4 + 4 * tangent) : angle > 0.98 ? 3 : narrow ? 4.5 : 7.4,
      e.len * (arc ? 0.66 : 0.36),
      next.len * (arc ? 0.62 : 0.36),
    )
    const inLane = lane(e),
      outLane = lane(next)
    const signal = e.signal
    if (
      signal &&
      e.len > signal.line + 4.45 &&
      (!leg || leg.id === 'station' || e.len - signal.line - 4.2 > along(e, leg.p) + 6)
    )
      put(point(e, e.len - signal.line - 4.2, inLane), 10, signal.axis)
    const a = point(e, e.len - turn, inLane),
      b = point(next, turn, outLane)
    if (arc) {
      // A weighted quadratic keeps the heading change spread across the
      // whole corner. A tight bridge approach needs room before its kerb.
      const control = point(e, e.len - inLane * tangent * 0.55, inLane * 0.55)
      const weight = Math.sqrt((1 + angle) / 2)
      for (let j = 0; j <= 18; j++) {
        const u = j / 18,
          v = 1 - u,
          h = v * v + 2 * u * v * weight + u * u
        const value = (key: 'x' | 'z') =>
          (v * v * a[key] + 2 * u * v * weight * control[key] + u * u * b[key]) / h
        put({ x: value('x'), z: value('z') }, angle < 0 ? 3.8 : 4.8)
      }
      continue
    }
    // Bias sharp inside turns toward the centre of the intersection to
    // keep the rear axle away from pedestrians on the corner.
    const c = mix(
      point(e, e.len, sharp > 0.5 ? 0.22 : inLane),
      point(next, 0, sharp > 0.5 ? 0.22 : outLane),
      0.5,
    )
    if (angle > 0.997) put(c, e.road.w < 3 ? 6.9 : 11.8)
    else curve(a, c, b, angle > 0.77 ? 8.5 : 4.7)
  }
  for (const stop of stops)
    if (!clear(stop.pos.x, stop.pos.z, 0.36)) {
      const p = stop.pos
      const candidates = [-0.66, 0.61, -1.16, -1.76, -2.4].map((u) => local(p.x, p.z, p.a, u, 0.19))
      const backup = candidates.find((q) => clear(q.x, q.z, 0.38))
      if (!backup) throw Error(stop.name + ' 未找到安全的公交候车点')
      stop.pos = backup
    }
  const length = knots.at(-1)!.at + distance(knots.at(-1)!, knots[0])
  const wrap = (x: number) => (x + length) % length
  const sample = (m: number) => {
    const s = wrap(m)
    let lo = 0,
      hi = knots.length
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (knots[mid].at <= s) lo = mid
      else hi = mid
    }
    const a = knots[lo],
      b = knots[hi] ?? knots[0]
    const t = (s - a.at) / ((b.at || length) - a.at)
    return mix(a, b, t)
  }
  function pose(m: number) {
    const head = sample(m + 2.1),
      tail = sample(m - 2.1)
    return { ...sample(m), a: -Math.atan2(head.z - tail.z, head.x - tail.x) }
  }
  return { no: line.no, name: line.name, color: line.color, knots, length, stops, pose, wrap }
}
