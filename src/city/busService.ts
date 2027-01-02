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
  // Additional interlock only when a player starts crossing late in a stop.
  doorHold?: number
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
    if (b.doorHold) b.doorHold = Math.max(0, b.doorHold - dt)
    b.remain = Math.max(0, b.remain - dt, Math.min(0.58, b.doorHold ?? 0))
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
// A single forward pass over the route serves every row in the passenger
// timetable. Use the same deceleration curves, stops and lights as driving.
// Future changes in traffic cannot be known, so refresh against the real
// coach frequently and keep forecasts separate from its physical state.
function projection(b: Coach, t: number, until?: Platform) {
  const copy = { ...b },
    times = new Map<Platform, number>()
  const dt = 1 / 20
  const horizon = b.route.length / 2 + b.route.stops.length * (dwell + 30)
  let elapsed = 0
  while (elapsed < horizon) {
    if (copy.stop) {
      times.set(copy.stop, elapsed)
      if (copy.stop === until || times.size === b.route.stops.length) break
      elapsed += departureIn(copy)
      copy.doorHold = 0
      copy.stop = undefined
      copy.remain = 0
    }
    advance(copy, t + elapsed, dt, Infinity)
    elapsed += dt
  }
  return times
}
export function arrival(b: Coach, stop: Platform, t: number) {
  return projection(b, t, stop).get(stop) ?? Infinity
}
export function departureIn(bus: Coach) {
  return Math.max(bus.remain, bus.doorHold ?? 0)
}
export function service(net: Network, clear: (x: number, z: number, r: number) => boolean) {
  const routes = lines(net).map((l) => trace(net, l, clear))
  const fleet: Coach[] = []
  const ahead = new Map<Coach, Coach>()
  for (const route of routes) {
    const count = Math.ceil(route.length / 700)
    const row: Coach[] = []
    // Begin each line between the other lines' coaches on shared stretches.
    const offset =
      route.no === 'B1' ? 43 : route.no === 'B2' ? 109 : net.data.edition === 'illustration' ? 287 : 342
    for (let i = 0; i < count; i++) {
      const m = route.wrap((i * route.length) / count - offset)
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
  const approaching = (route: Route, stop: Platform, after?: Coach) => {
    let best = fleet.find((b) => b.route === route && b !== after)!,
      min = Infinity
    for (const b of fleet)
      if (b.route === route && b !== after) {
        if (b.stop === stop) return b
        // At the first instant after departure the odometer can still be
        // exactly on the stop marker. This coach is now one full lap away.
        const d = route.wrap(stop.at - b.m) || route.length
        if (d < min) {
          best = b
          min = d
        }
      }
    return best
  }
  const priority = junctionLimits(routes, fleet)
  let elapsed = 0
  let signalTime = 0
  const forecasts = new WeakMap<
    Coach,
    {
      at: number
      signal: number
      leave: number
      stop?: Platform
      next: Platform
      times: Map<Platform, number>
    }
  >()
  function estimate(bus: Coach, stop: Platform, full = false) {
    if (bus.stop === stop) return 0
    let record = forecasts.get(bus)
    const next = nextStop(bus)
    if (
      !record ||
      record.stop !== bus.stop ||
      record.next !== next ||
      (bus.stop && Math.abs(record.leave - elapsed - departureIn(bus)) > 0.1) ||
      elapsed - record.at >= 1.25 ||
      Math.abs(signalTime - record.signal - (elapsed - record.at)) > 0.15 ||
      !record.times.has(stop) ||
      (full && record.times.size < bus.route.stops.length)
    ) {
      record = {
        at: elapsed,
        signal: signalTime,
        leave: elapsed + departureIn(bus),
        stop: bus.stop,
        next,
        times: projection(bus, signalTime, full ? undefined : stop),
      }
      forecasts.set(bus, record)
    }
    return Math.max(0.1, (record.times.get(stop) ?? Infinity) - (elapsed - record.at))
  }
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
    signalTime = t + dt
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
    estimate,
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
