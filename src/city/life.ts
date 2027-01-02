import * as T from 'three'
import { makePerson, makeVehicle } from '../vehicles'
import { approachLimit, signalColor } from './intersection'
import { rng } from '../world/materials'
import { groundHeight } from '../world/layout'

import type { Road } from './types'
import { type Edge, type Kind, paired, usable, graphFor } from './trafficGraph'
import type { Coach, Service } from './busService'
import { touching, type TrafficBody } from './busPriority'
type Disc = { x: number; z: number; r: number }
type Player = { x: number; z: number; r?: number; parked?: Disc[]; hour?: number; rain?: boolean }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const distance = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
const yaw = (dx: number, dz: number) => Math.atan2(-dx, -dz)
function continuation(current: Edge, kind: Kind) {
  let best: Edge | undefined,
    score = -10
  for (const next of current.next) {
    if (next === current.back || !usable(next, kind)) continue
    const dot = current.dx * next.dx + current.dz * next.dz
    if (dot < -0.44 && kind !== 'walk') continue
    const rating =
      dot +
      (current.road === next.road ? 0.39 : current.road.n && current.road.n === next.road.n ? 0.28 : 0)
    if (rating > score) {
      score = rating
      best = next
    }
  }
  return best
}
function lane(e: Edge, kind: Kind, side: number) {
  const { w, s } = e.road
  if (paired(e) && kind === 'walk') return (e.reverse ? -1 : 1) * (w + s * 0.56)
  if (kind === 'car') return clamp(w * 0.41, 1.06, w - 1.07)
  if (kind === 'bike') return Math.max(1.01, w - 0.637)
  return side * (s > 0 ? w + s * (side < 0 ? 0.397 : 0.638) : Math.min(0.65, w * 0.413))
}

export function cityCrowd(town: T.Group, roads: Road[], allowed: (x: number, z: number) => boolean) {
  const nearby = graphFor(roads).closest,
    random = rng(124816)
  const obstacles: Disc[] = [],
    customers: Disc[] = []
  // The render pass also puts distant bus silhouettes in obstacles for the
  // player's collision queries. Traffic uses live positions at simulation time.
  let occupied = obstacles
  const projected: (Disc & { dx: number; dz: number })[] = []
  let network: Service | undefined
  let focus: (() => Coach | undefined) | undefined
  let trafficTime = -Infinity
  let context: { player: Player; dusk: boolean; served: number } | undefined
  const draw: (() => void)[] = []
  const moving: TrafficBody[] = []
  const stoppedFor = new Map<Coach, number>()
  const group = new T.Group()
  group.name = '城区行人与靠右车流'
  town.add(group)
  let candidates: ReturnType<typeof nearby> = []
  let lastX = Infinity,
    lastZ = Infinity,
    initialized = false,
    prior = 0
  const avatar: Disc = { x: 0, z: 0, r: 0.34 }
  const jobs = [
    'customer',
    'resident',
    'elder',
    'commuter',
    'clerk',
    'courier',
    'customer',
    'cleaner',
    'commuter',
    'elder',
    'resident',
    'customer',
  ]

  function agent(id: number, kind: Kind) {
    const walk = kind === 'walk',
      car = kind === 'car'
    const human = walk ? makePerson(id + 19, jobs[id]) : undefined
    const vehicle = kind !== 'walk' ? makeVehicle(kind, car ? id - 11 : id - 15) : undefined
    const root = human?.root ?? vehicle!.root
    root.visible = false
    group.add(root)
    const radius = walk ? 0.252 : car ? 0.895 : 0.343,
      axle = walk ? 0 : car ? 1.037 : 0.521
    const shape = (walk ? [0] : car ? [-axle, 0, axle] : [-axle, axle]).map((k) => {
      const point = { x: 1e6, z: 1e6, r: radius }
      obstacles.push(point)
      if (walk) customers.push(point)
      return { k, point }
    })
    let edge: Edge | undefined,
      next: Edge | undefined,
      at = 0,
      side = id % 2 === 0 ? 1 : -1
    let dist = 0,
      v = 0,
      wait = 0,
      blocked = 0,
      simulation = 0,
      respawn = 0,
      steer = 0
    const body = { x: 1e6, z: 1e6, a: 0, half: car ? 1.95 : walk ? 0.246 : 0.895, width: radius }
    moving.push(body)
    let reversing = 0,
      queued = 0
    let homeLane = 0,
      offset = 0,
      heading = 0,
      lastAnimation = -1,
      turnAt = 12 + id * 2.5
    const cruise = car
      ? 5.48 + random() * 2.11
      : walk
        ? jobs[id] === 'elder'
          ? 0.82
          : jobs[id] === 'cleaner'
            ? 0.66
            : 1.06 + random() * 0.49
        : 3.14 + random() * 0.88
    function forget() {
      edge = next = undefined
      root.visible = false
      body.x = body.z = 1e6
      for (const { point } of shape) point.x = point.z = 1e6
    }
    function transform(x: number, z: number) {
      body.x = x
      body.z = z
      body.a = heading + Math.PI / 2
      root.position.set(x, groundHeight(x, z) + 0.009, z)
      root.rotation.y = heading
      for (const { k, point } of shape) {
        point.x = x - Math.sin(heading) * k
        point.z = z - Math.cos(heading) * k
      }
    }
    function spawn(player: Player) {
      if (!candidates.length) return false
      for (let k = 0; k < 32; k++) {
        const index = Math.floor(random() ** 2 * Math.min(candidates.length, k < 16 ? 6 : 23))
        const near = candidates[index]
        let e = near.edge
        if (!usable(e, kind)) continue
        const first = walk ? 4.69 + id * 2.581 : 23 + (id - 12) * 5.57
        const goal = initialized ? 51 + random() * (walk ? 26 : 41) : first + (k % 4) * 3.7
        const delta =
          (random() > 0.5 ? 1 : -1) *
          Math.max(3, Math.sqrt(Math.max(0, goal * goal - near.dist * near.dist)))
        let s = clamp(near.along + delta, e.len * 0.091, e.len * 0.909)
        const towardsPlayer = random() < (initialized ? 0.81 : 0.56)
        if ((walk || !paired(e)) && towardsPlayer === delta > 0) {
          e = e.back
          s = e.len - s
        }
        const path = continuation(e, kind)
        if (!walk && !path && e.len - s < 13) continue
        const lateral = lane(e, kind, side)
        const x = e.x + s * e.dx - lateral * e.dz,
          z = e.z + s * e.dz + lateral * e.dx
        const range = Math.hypot(x - player.x, z - player.z)
        if (range < (initialized ? 45 : walk ? 3.06 : 16) || range > (walk ? 81 : 107)) continue
        if (!initialized && walk && id < 4 && k < 16 && range > 17) continue
        if (walk && !allowed(x, z)) continue
        // Do not inject an endless queue of slow traffic onto the same
        // narrow lane in front of a moving observer. Prefer side roads,
        // the opposite carriageway, or a vehicle approaching from behind.
        if (
          !walk &&
          network &&
          initialized &&
          network.fleet.some((b) => {
            const dx = x - b.x,
              dz = z - b.z,
              c = Math.cos(b.a),
              s = Math.sin(b.a)
            const u = dx * c - dz * s
            return u > 0 && u < 99 && Math.abs(dx * s + dz * c) < 3.7 && e.dx * c - e.dz * s > 0.72
          })
        )
          continue
        const free = (p: Disc) =>
          Math.hypot(x - p.x, z - p.z) > axle + radius + p.r + (walk ? 1.27 : 4.42)
        if (!occupied.every(free) || (player.parked && !player.parked.every(free))) continue
        edge = e
        next = path
        at = s
        offset = homeLane = lateral
        heading = yaw(e.dx, e.dz)
        v = cruise * 0.81
        wait = blocked = 0
        reversing = queued = 0
        lastAnimation = -1
        root.visible = true
        transform(x, z)
        return true
      }
      return false
    }
    function retreat() {
      if (!edge) return
      at = edge.len - at
      edge = edge.back
      next = continuation(edge, kind)
      side *= -1
      homeLane *= -1
      offset *= -1
      turnAt = dist + 23 + id * 1.481
      wait = 0.328 + random() * 0.51
      blocked = 0
      v = 0
    }
    function update(t: number, dt: number, dusk: boolean, player: Player, sale: boolean) {
      if (edge && distance(root.position, player) > (walk ? 87 : 112)) forget()
      if (!edge) {
        if (t < respawn) return
        if (!spawn(player)) {
          respawn = t + 0.77 + random() * 0.56
          return
        }
      }
      if (walk && id < 5 && wait <= 0 && dist > turnAt) {
        const dx = root.position.x - player.x,
          dz = root.position.z - player.z
        if (Math.hypot(dx, dz) > 27 + id * 3.1 && dx * edge!.dx + dz * edge!.dz > 0) retreat()
      }
      const e = edge!
      const x = root.position.x,
        z = root.position.z,
        range = Math.hypot(player.x - x, player.z - z)
      // Distant agents remain on the same segment but do not need a 60 Hz pose.
      simulation += dt
      if (lastAnimation !== -1 && range > 43 && simulation < 0.054) return
      dt = Math.min(simulation, 0.118)
      simulation = 0
      const rest = e.len - at
      let desired = cruise * (walk && dusk ? 0.94 : 1)
      if (e.next.length > 2 && rest < 13) desired = Math.min(desired, car ? 3.56 : 2.34)
      if (!next) desired = Math.min(desired, Math.sqrt(Math.max(0, rest - axle - 0.41) * 4))
      const limit = e.signal
        ? approachLimit(
            rest - e.signal.line - axle - radius - 0.31,
            v,
            signalColor(t, e.signal.axis),
            walk,
          )
        : Infinity
      const obeying = limit < desired
      desired = Math.min(desired, limit)
      if (walk && sale && range < 7.2) wait = 1.38 + random()
      if (wait > 0) {
        wait = Math.max(0, wait - dt)
        desired = 0
      }
      const rightX = -e.dz,
        rightZ = e.dx
      let goal = homeLane
      let jam = false
      const avoid = (p: Disc) => {
        const px = p.x - x,
          pz = p.z - z,
          ahead = px * e.dx + pz * e.dz
        if (ahead < -0.055 || ahead > (car ? 18 : walk ? 2.93 : 7) + p.r) return
        const lateral = px * rightX + pz * rightZ,
          margin = radius + p.r + 0.124
        if (Math.abs(lateral) >= margin) return
        const left = offset + lateral - margin,
          right = offset + lateral + margin
        let low: number, high: number
        if (walk) {
          low = (e.road.s > 0 ? e.road.w + 0.333 : 0.131) * side
          high = (e.road.s > 0 ? e.road.w + e.road.s - 0.33 : e.road.w - 0.246) * side
          if (side < 0) [low, high] = [high, low]
        } else {
          low = car ? 1.03 : 0.818
          high = e.road.w - radius - 0.096
        }
        const mayPass =
          walk || p === avatar || !!player.parked?.includes(p) || (blocked > 1.5 && p.r < 0.35)
        if (mayPass) {
          if (right <= high) goal = right
          else if (left >= low) goal = left
        }
        const gap = ahead - axle - margin - (walk ? 0.113 : 0.52)
        if (gap < 0.148) jam = true
        desired = Math.min(desired, Math.sqrt(Math.max(0, gap) * (car ? 7.2 : 3.9)))
      }
      avoid(avatar)
      player.parked?.forEach(avoid)
      for (const p of occupied) {
        if (p === shape[0].point || p === shape[1]?.point || p === shape[2]?.point) continue
        avoid(p)
      }
      // Do not enter a junction across a bus's braking path. A vehicle
      // already in that path continues through while the bus yields.
      if (!walk) {
        let nearest = Infinity
        let conflict = false
        for (const p of projected) {
          const px = p.x - x,
            pz = p.z - z
          if (Math.abs(px) > 26 || Math.abs(pz) > 26) continue
          const lateral = px * rightX + pz * rightZ
          if (Math.abs(lateral) > radius + p.r + 0.21) continue
          const head = px * e.dx + pz * e.dz
          if (head < -axle - radius - p.r) continue
          const heading = e.dx * p.dx + e.dz * p.dz
          // Opposing lanes can narrow at a corner. Take the kerb before
          // reaching the coach instead of stopping nose-to-nose.
          if (heading < -0.56) {
            goal = Math.max(homeLane, e.road.w - radius - 0.08)
            if (Math.abs(head) < 8) conflict = true
            continue
          }
          if (heading > 0.74) {
            goal = Math.max(homeLane, e.road.w - radius - 0.1)
            continue
          }
          if (Math.abs(head) < 5) conflict = true
          nearest = Math.min(nearest, head - axle - radius - p.r)
        }
        if (nearest > 0.26 && nearest < 21) {
          desired = Math.min(desired, Math.sqrt(Math.max(0, nearest - 1.1) * (car ? 7.1 : 4)))
          if (nearest < 0.7) jam = true
        }
        queued = conflict && v < 0.08 ? queued + dt : 0
        if (queued > 1.48 && reversing <= 0) {
          reversing = 2.2
          queued = 0
        }
        if (reversing > 0) {
          reversing = Math.max(0, reversing - dt)
          goal = Math.max(homeLane, e.road.w - radius - 0.06)
          desired = 0
          jam = true
        }
      }
      const braking = desired < v - 0.236 || desired < 0.05
      v += clamp(desired - v, -dt * (car ? 6.47 : 4.12), dt * (car ? 2.12 : 1.94))
      if (jam) v = 0
      const lateralStep = clamp(goal - offset, -dt * 0.97, dt * 0.97)
      const forward = reversing > 0 ? -Math.min(at, dt * 1.57) : v * dt
      // Smooth convergence to the next segment's offset avoids lateral jumps
      // when the direction or width of a polyline changes at a junction.
      const aim = clamp(1 - rest / (walk ? 1.84 : 4.56), 0, 1)
      let tx = e.x + (at + forward) * e.dx + (offset + lateralStep) * rightX
      let tz = e.z + (at + forward) * e.dz + (offset + lateralStep) * rightZ
      if (next && aim > 0) {
        const entry = lane(next, kind, side)
        tx += (next.x - next.dz * entry - (e.x + e.dx * e.len + rightX * offset)) * aim * 0.5
        tz += (next.z + next.dx * entry - (e.z + e.dz * e.len + rightZ * offset)) * aim * 0.5
      }
      const len = Math.hypot(tx - x, tz - z),
        fraction = len < 0.00001 ? 0 : Math.min(1, (Math.abs(forward) + Math.abs(lateralStep)) / len)
      let nx = x + (tx - x) * fraction,
        nz = z + (tz - z) * fraction
      let nextHeading = desired > 0 && len > 0.004 ? yaw(tx - x, tz - z) : yaw(e.dx, e.dz)
      if (reversing > 0) nextHeading = heading
      if (walk && range < 1.95 && avatar.r < 0.5 && v < 0.08)
        nextHeading = yaw(player.x - x, player.z - z)
      let delta = Math.atan2(Math.sin(nextHeading - heading), Math.cos(nextHeading - heading))
      delta = clamp(delta, -dt * (walk ? 4.82 : 1.3), dt * (walk ? 4.82 : 1.3))
      const a = heading + delta
      const blockedBy = (p: Disc) => {
        if (Math.abs(nx - p.x) > axle + radius + p.r || Math.abs(nz - p.z) > axle + radius + p.r)
          return false
        for (const { k, point } of shape) {
          const gap = Math.hypot(nx - Math.sin(a) * k - p.x, nz - Math.cos(a) * k - p.z)
          if (gap < radius + p.r + 0.019 && gap < distance(point, p)) return true
        }
        return false
      }
      let hit = (walk && !allowed(nx, nz)) || blockedBy(avatar) || player.parked?.some(blockedBy)
      if (network && !walk && !hit) {
        const candidate = { x: nx, z: nz, a: a + Math.PI / 2, half: body.half, width: body.width }
        for (const bus of network.fleet)
          if (touching(bus, candidate, 0.052) && !touching(bus, body, 0.052)) {
            hit = true
            break
          }
      }
      if (!hit)
        for (const p of occupied) {
          if (p === shape[0].point || p === shape[1]?.point || p === shape[2]?.point) continue
          if (blockedBy(p)) {
            hit = true
            break
          }
        }
      if (hit) {
        nx = x
        nz = z
        v = 0
      } else {
        at += forward
        offset += lateralStep
        heading = a
        dist += forward
      }
      steer = T.MathUtils.damp(steer, clamp((delta / Math.max(0.01, dt)) * 0.4, -0.39, 0.39), 8, dt)
      transform(nx, nz)
      // A temporary queue should clear itself first. A background road user
      // trapped across a blocked junction can exhaust all sidestep/retreat
      // options. Only recycle that agent, never an occupied bus or player.
      if (
        network &&
        !obeying &&
        network.fleet.some(
          (b) =>
            (stoppedFor.get(b) ?? 0) > 7 &&
            Math.abs(b.x - nx) < 9 &&
            Math.abs(b.z - nz) < 9 &&
            touching(b.route.pose(b.m + 0.25), body),
        )
      ) {
        forget()
        respawn = t + 2
        return
      }
      if (!obeying && wait <= 0 && v < 0.046) blocked += dt
      else blocked = 0
      if (next && at >= e.len) {
        at -= e.len
        edge = next
        homeLane = lane(edge, kind, side)
        offset = homeLane
        next = continuation(edge, kind)
      } else if (blocked > 1.31 && walk) retreat()
      else if (blocked > 3.1 && !walk && range > 38) {
        forget()
        respawn = t + 1.12
        return
      }
      if (lastAnimation < 0 || range < 32 || t - lastAnimation > 0.077) {
        draw[id] = () => {
          human?.update(t + id * 0.65, v, false, player.rain)
          vehicle?.update(dist, v, steer, braking, true, false, dusk)
        }
        lastAnimation = t
      }
    }
    return update
  }
  const residents = jobs.map((_, id) => agent(id, 'walk'))
  const cars = [12, 13, 14, 15].map((id) => agent(id, 'car'))
  const bikes = [16, 17].map((id) => agent(id, 'bike'))
  const steps = [...residents, ...cars, ...bikes]
  let staticDiscs: Disc[] = []
  function move(t: number, dt: number, dusk: boolean, player: Player, served: number) {
    if (Math.hypot(player.x - lastX, player.z - lastZ) > 19) {
      initialized = Number.isFinite(lastX) && Math.hypot(player.x - lastX, player.z - lastZ) < 102
      candidates = nearby(player)
      lastX = player.x
      lastZ = player.z
    }
    avatar.x = player.x
    avatar.z = player.z
    avatar.r = player.r ?? 0.34
    if (network) {
      projected.length = 0
      occupied.length = staticDiscs.length
      for (const bus of network.fleet) {
        if (bus.speed < 0.15 && !bus.stop) stoppedFor.set(bus, (stoppedFor.get(bus) ?? 0) + dt)
        else stoppedFor.delete(bus)
        if (Math.abs(bus.x - player.x) > 151 || Math.abs(bus.z - player.z) > 151) continue
        const c = Math.cos(bus.a),
          s = Math.sin(bus.a)
        for (const k of [-3.19, -1.59, 0, 1.59, 3.19])
          occupied.push({ x: bus.x + k * c, z: bus.z - k * s, r: 1.401 })
        if (bus.remain > 1.1) continue
        const horizon = 12 + Math.min(26, bus.speed * 2.34)
        for (let m = 3; m < horizon; m += 1.64) {
          const p = bus.route.pose(bus.m + m)
          projected.push({ x: p.x, z: p.z, r: 1.38, dx: Math.cos(p.a), dz: -Math.sin(p.a) })
        }
      }
    }
    for (const step of steps) step(t, Math.min(0.1, Math.max(dt, 0)), dusk, player, served > prior)
    prior = served
    initialized = true
  }
  function attachTransit(service: Service, aboard: () => Coach | undefined) {
    network = service
    focus = aboard
    staticDiscs = obstacles.filter((d) => !('u' in d))
    occupied = staticDiscs.slice()
    let accumulated = 0
    service.attachTraffic((t, dt) => {
      accumulated += dt
      if (context && accumulated >= 1 / 20 - 1e-7) {
        const { player, dusk, served } = context,
          ride = focus?.()
        const observer = ride ? { ...player, x: ride.x, z: ride.z, r: 0 } : player
        move(t, Math.min(0.076, accumulated), dusk, observer, served)
        trafficTime = t + dt
        accumulated = 0
      }
      return moving
    })
  }
  function update(t: number, dt: number, dusk: boolean, player: Player, served: number) {
    context = { player, dusk, served }
    if (!network || t - trafficTime > 0.1 || Math.hypot(player.x - lastX, player.z - lastZ) > 45) {
      move(t, dt, dusk, player, served)
      trafficTime = t
    }
    for (const updatePose of draw) updatePose?.()
    draw.length = 0
  }
  return { obstacles, customers, update, attachTransit }
}
