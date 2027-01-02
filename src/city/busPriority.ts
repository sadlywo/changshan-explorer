import type { Route } from './busRoute.ts'
import type { Coach } from './busService.ts'

// A stopped coach may creep a few centimetres each time a car adjusts its
// steering. Keep that queue's age until it has actually cleared some ground.
// travel is cumulative, so crossing the route origin does not restart it.
export function queueClock() {
  const delays = new WeakMap<Coach, { start: number; seconds: number }>()
  return {
    tick(bus: Coach, dt: number) {
      const pending = delays.get(bus)
      if (bus.stop || (pending && (bus.travel - pending.start >= 1.85 || bus.speed > 1.2))) {
        delays.delete(bus)
      } else if (pending) pending.seconds += dt
      else if (bus.speed < 0.15) delays.set(bus, { start: bus.travel, seconds: dt })
    },
    get(bus: Coach) {
      return delays.get(bus)?.seconds ?? 0
    },
  }
}

type Mark = { x: number; z: number; m: number; route: Route; c: number; s: number }
type Span = { r: Route; start: number; end: number }
type Zone = { a: Span; b: Span }
type Point = { x: number; z: number; a: number }

// Traffic uses half-extents in metres with the same heading as route.pose.
export type TrafficBody = Point & { half: number; width: number }
export function separation(a: Point, b: TrafficBody, margin = 0) {
  const x = b.x - a.x,
    z = b.z - a.z
  if (Math.abs(x) > 10 || Math.abs(z) > 10) return Infinity
  const ca = Math.cos(a.a),
    sa = Math.sin(a.a),
    cb = Math.cos(b.a),
    sb = Math.sin(b.a)
  const dot = Math.abs(ca * cb + sa * sb),
    cross = Math.abs(sa * cb - ca * sb)
  const l = 4.04 + margin,
    w = 1.219 + margin
  return Math.max(
    Math.abs(x * ca - z * sa) - (l + b.half * dot + b.width * cross),
    Math.abs(x * sa + z * ca) - (w + b.width * dot + b.half * cross),
    Math.abs(x * cb - z * sb) - (b.half + l * dot + w * cross),
    Math.abs(x * sb + z * cb) - (b.width + w * dot + l * cross),
  )
}
export function touching(a: Point, b: TrafficBody, margin = 0.085) {
  return separation(a, b, margin) < 0
}
function crosses(
  x: number,
  z: number,
  ca: number,
  sa: number,
  cb: number,
  sb: number,
  l: number,
  w: number,
) {
  const parallel = Math.abs(ca * cb + sa * sb),
    normal = Math.abs(sa * cb - ca * sb)
  const u = l * (1 + parallel) + w * normal,
    v = w * (1 + parallel) + l * normal
  return (
    Math.abs(x * ca - z * sa) < u &&
    Math.abs(x * cb - z * sb) < u &&
    Math.abs(x * sa + z * ca) < v &&
    Math.abs(x * sb + z * cb) < v
  )
}

// A directed edge can be shared by two lines. A line can also cross itself
// on its way back from the station. Compare oriented vehicle envelopes, not
// just lane centre intersections. A small margin covers sample spacing.
export function conflictZones(routes: Route[]) {
  const cells = new Map<number, Mark[]>(),
    zones: Zone[] = []
  const span = (p: Mark) => ({ r: p.route, start: p.m, end: p.m })
  const extend = (s: Span, m: number) => {
    s.start = Math.min(s.start, m)
    s.end = Math.max(s.end, m)
  }
  for (const route of routes) {
    for (let m = 0; m < route.length; m += 1) {
      const p = route.pose(m)
      const a = { x: p.x, z: p.z, c: Math.cos(p.a), s: Math.sin(p.a), route, m }
      const cell = Math.floor(p.x / 10) * 65536 + Math.floor(p.z / 10)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const row = cells.get(cell + j * 65536 + k)
          if (!row) continue
          for (const b of row) {
            if (route === b.route && Math.min(m - b.m, route.length - m + b.m) < 18) continue
            const dx = a.x - b.x,
              dz = a.z - b.z
            if (
              Math.abs(dx) > 10 ||
              Math.abs(dz) > 10 ||
              !crosses(dx, dz, a.c, a.s, b.c, b.s, 4.59, 1.3)
            )
              continue
            // Adjacent same-direction lanes can coincide over a long stretch.
            // Use short sections so the leader releases the road behind it.
            const zone = zones.find(
              (q) =>
                q.a.r === route &&
                q.b.r === b.route &&
                m - q.a.end < 3 &&
                m - q.a.start < 28 &&
                b.m >= q.b.start - 3 &&
                b.m <= q.b.end + 3,
            )
            if (zone) {
              extend(zone.a, m)
              extend(zone.b, b.m)
            } else zones.push({ a: span(a), b: span(b) })
          }
        }
      const row = cells.get(cell)
      if (row) row.push(a)
      else cells.set(cell, [a])
    }
  }
  // The spatial grid can discover a corner from two disjoint buckets before
  // the sweeps meet. One reservation must cover that entire movement.
  const contains = (u: Span, v: Span) => u.r === v.r && u.start <= v.start && u.end >= v.end
  return zones.filter(
    (q, i) =>
      !zones.some(
        (v, j) =>
          i !== j &&
          contains(v.a, q.a) &&
          contains(v.b, q.b) &&
          (j < i || !contains(q.a, v.a) || !contains(q.b, v.b)),
      ),
  )
}

// Give an approaching bus an exclusive right of way until its rear clears.
// A bus already inside takes precedence. A bus stopped at a red light before
// the entry cannot reserve a junction against moving traffic.
export function junctionLimits(routes: Route[], fleet: Coach[]) {
  const zones = conflictZones(routes)
  const rows = new Map(routes.map((r) => [r, fleet.filter((b) => b.route === r)]))
  const limits = new Float64Array(fleet.length)
  function nearest(s: Span) {
    let best: Coach | undefined,
      d = 36
    for (const bus of rows.get(s.r)!) {
      const gap = s.r.wrap(s.end + 1 - bus.m) - (s.end - s.start + 2)
      if (gap < d) {
        best = bus
        d = gap
      }
    }
    return best ? { bus: best, gap: d } : undefined
  }
  return () => {
    limits.fill(Infinity)
    for (const z of zones) {
      const a = nearest(z.a),
        b = nearest(z.b)
      if (!a || !b || a.bus === b.bus) continue
      const time = (v: typeof a) =>
        v.gap < 0 ? v.gap : v.bus.remain + v.gap / Math.max(v.bus.speed, 0.6)
      const ta = time(a),
        tb = time(b)
      const yieldTo = ta < tb || (ta === tb && a.bus.index < b.bus.index) ? b : a
      if (yieldTo.gap >= 0)
        limits[yieldTo.bus.index] = Math.min(limits[yieldTo.bus.index], Math.max(0, yieldTo.gap - 0.25))
    }
    return limits
  }
}

// Check along the actual turning path. A tangent ray would hit vehicles
// stopped in the neighbouring lane and miss the inside rear corner.
export function roadGap(bus: Coach, bodies: TrafficBody[]) {
  let near = false
  const horizon = Math.min(34, 9 + (bus.speed * bus.speed) / 5.1)
  for (const b of bodies)
    if (Math.abs(bus.x - b.x) < horizon + 7 && Math.abs(bus.z - b.z) < horizon + 7) {
      near = true
      break
    }
  if (!near) return Infinity
  for (let u = 0.25; u <= horizon; u += 0.74) {
    const p = bus.route.pose(bus.m + u)
    for (const b of bodies) {
      if (Math.abs(p.x - b.x) > 7 || Math.abs(p.z - b.z) > 7) continue
      if (touching(p, b)) return Math.max(0, u - 0.93)
    }
  }
  return Infinity
}
export type TrafficStep = (t: number, dt: number) => TrafficBody[]
