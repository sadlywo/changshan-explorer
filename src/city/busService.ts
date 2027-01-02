import { distance, lines, trace, type Platform, type Route } from './busRoute.ts'
import { signalColor } from './intersection.ts'
import { junctionLimits, roadGap, type TrafficStep } from './busPriority.ts'
import type { Network } from './network'
import type { Pose } from '../save/game'
export type Disc = { x: number; z: number; r: number }
export const dwell = 12
const clamp = (v: number, l: number, h: number) => Math.min(h, Math.max(l, v))
export type Coach = Pose & {
  index: number
  route: Route
  m: number
  speed: number
  travel: number
  next: number
  stop?: Platform
  remain: number
  brake: boolean
}
function firstAfter(r: Route, m: number) {
  const n = r.knots.findIndex((k) => k.at > m)
  return n < 0 ? 0 : n
}
export function nextStop(b: Coach) {
  const stops = b.route.stops
  return stops.find((s) => s.at > b.m + 0.0001) ?? stops[0]
}
export function closest(r: Route, p: Pose) {
  return r.stops.reduce((a, b) => (distance(p, b.pos) < distance(p, a.pos) ? b : a))
}
function advance(b: Coach, t: number, dt: number, gap: number) {
  if (b.remain > 0) {
    b.remain = Math.max(0, b.remain - dt)
    if (!b.remain) b.stop = undefined
    return
  }
  const { route: r } = b
  let limit = Math.min(11.8, Math.sqrt(Math.max(0, gap) * 5.5))
  const cap = (target: number, d: number) => {
    limit = Math.min(limit, Math.sqrt(target * target + 5.1 * d))
  }
  for (let j = 0; j < r.knots.length; j++) {
    const k = r.knots[(b.next + j) % r.knots.length],
      d = r.wrap(k.at - b.m)
    if (d > 34) break
    cap(k.limit, d)
    if (k.stop) {
      cap(0, d)
      gap = Math.min(gap, d)
      break
    }
    if (k.axis !== undefined) {
      const phase = signalColor(t, k.axis)
      if (phase === 0 || (phase === 1 && b.speed * b.speed < 8 * d)) {
        cap(0, Math.max(0, d - 0.12))
        gap = Math.min(gap, Math.max(0, d - 0.12))
        break
      }
    }
  }
  b.brake = limit < b.speed - 0.06 || limit < 0.1
  b.speed = clamp(limit, b.speed - 4.6 * dt, b.speed + 1.98 * dt)
  let step = Math.min(Math.max(0, gap), b.speed * dt)
  if (step <= 0) {
    b.speed = 0
    return
  }
  while (step > 0) {
    const node = r.knots[b.next],
      d = r.wrap(node.at - b.m)
    if (step < d) {
      b.m = r.wrap(b.m + step)
      b.travel += step
      break
    }
    b.travel += d
    b.m = node.at
    step -= d
    b.next = (b.next + 1) % r.knots.length
    if (node.stop) {
      b.speed = 0
      b.brake = true
      b.remain = dwell
      b.stop = node.stop
      return
    }
  }
}
// The arrival board projects the nearest vehicle with the same stop, signal
// and braking rules used on the road. A queue can still delay the prediction.
export function arrival(b: Coach, stop: Platform, t: number) {
  const copy = { ...b }
  for (let i = 0; i < 2400; i++) {
    if (copy.stop === stop) return i / 10
    advance(copy, t + i / 10, 0.1, Infinity)
  }
  return Infinity
}
export function service(net: Network, clear: (x: number, z: number, r: number) => boolean) {
  const routes = lines(net).map((l) => trace(net, l, clear))
  const fleet: Coach[] = []
  const ahead = new Map<Coach, Coach>()
  for (const route of routes) {
    const count = Math.ceil(route.length / 700)
    const row: Coach[] = []
    for (let i = 0; i < count; i++) {
      const m = route.wrap((i * route.length) / count - (route.no === 'B1' ? 43 : 109))
      const bus = {
        index: fleet.length,
        ...route.pose(m),
        route,
        m,
        next: firstAfter(route, m),
        speed: 6,
        travel: 0,
        remain: 0,
        brake: false,
      }
      fleet.push(bus)
      row.push(bus)
    }
    row.forEach((b, i) => ahead.set(b, row[(i + 1) % count]))
  }
  const platform = (p: Pose, radius = 4.7) => {
    let best
    for (const route of routes) {
      const stop = closest(route, p),
        d = distance(p, stop.pos)
      if (d < radius) {
        best = { route, stop }
        radius = d
      }
    }
    return best
  }
  const approaching = (route: Route, stop: Platform) => {
    let best = fleet.find((b) => b.route === route)!,
      min = Infinity
    for (const b of fleet)
      if (b.route === route) {
        if (b.stop === stop) return b
        const d = route.wrap(stop.at - b.m)
        if (d < min) {
          best = b
          min = d
        }
      }
    return best
  }
  const priority = junctionLimits(routes, fleet)
  let elapsed = 0
  let traffic: TrafficStep | undefined
  let onDock: ((bus: Coach, stop: Platform, time: number) => void) | undefined
  function attachStopListener(listener: NonNullable<typeof onDock>) {
    onDock = listener
  }
  function attachTraffic(step: TrafficStep) {
    traffic = step
  }
  function tick(t: number, dt: number, blockers: Disc[] = []) {
    elapsed += dt
    const trafficBodies = traffic?.(t, dt)
    const limits = priority()
    for (const b of fleet) {
      let gap = Math.min(limits[b.index], b.route.wrap(ahead.get(b)!.m - b.m) - 10.3)
      if (trafficBodies) gap = Math.min(gap, roadGap(b, trafficBodies))
      for (const p of blockers) {
        const x = p.x - b.x,
          z = p.z - b.z
        if (Math.abs(x) > 38 || Math.abs(z) > 38) continue
        const c = Math.cos(b.a),
          s = Math.sin(b.a)
        const d = x * c - z * s
        if (d > 0 && Math.abs(x * s + z * c) < 1.21 + p.r) gap = Math.min(gap, d - 4.26 - p.r)
      }
      const previousStop = b.stop
      advance(b, t, dt, gap)
      if (b.speed > 0 || b.stop) Object.assign(b, b.route.pose(b.m))
      if (b.stop && !previousStop) onDock?.(b, b.stop, elapsed)
    }
  }
  return {
    routes,
    fleet,
    platform,
    approaching,
    tick,
    attachTraffic,
    attachStopListener,
    clear,
    get elapsed() {
      return elapsed
    },
  }
}
export type Service = ReturnType<typeof service>
