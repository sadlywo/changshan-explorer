import * as T from 'three'
import { makePerson, makeVehicle } from '../vehicles'
import { approachLimit, signalColor, signalFor, type Signal } from './intersection'
import { rng } from '../world/materials'
import { groundHeight } from '../world/layout'

type Road = { n: string; k: string; b: boolean; p: [number, number][]; s: number; w: number }
type Disc = { x: number; z: number; r: number }
type Player = { x: number; z: number; r?: number; parked?: Disc[]; hour?: number; rain?: boolean }
type Kind = 'walk' | 'bike' | 'car'
type Edge = {
  x: number
  z: number
  dx: number
  dz: number
  len: number
  road: Road
  next: Edge[]
  signal?: Signal
  back: Edge
  reverse?: boolean
  divided?: boolean
  underDeck?: boolean
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const cell = 72
const hash = (x: number, z: number) => Math.floor(x / cell) * 65536 + Math.floor(z / cell)
const distance = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
const yaw = (dx: number, dz: number) => Math.atan2(-dx, -dz)
// Paired decks use the forward geometry of each carriageway.
const bridgeDeck = (e: Edge) =>
  e.road.b && ['常山大桥', '金川大桥', '徐村大桥', '富足山大桥'].includes(e.road.n)
const paired = (e: Edge) => e.divided || bridgeDeck(e)
const usable = (e: Edge, kind: Kind) =>
  !e.underDeck &&
  (kind === 'walk'
    ? e.road.k !== 'motorway' && e.road.k !== 'trunk'
    : !(e.reverse && paired(e)) &&
      e.road.s > 0 &&
      e.road.w >= (kind === 'car' ? 2.6 : 1.92) &&
      !['footway', 'pedestrian', 'steps', 'path', 'cycleway'].includes(e.road.k))

// Keep paths directed to make hand-offs across ways cheap. The two sides of
// a bridge meet the ground only at shared path nodes, never at a 2D crossing.
function makeGraph(roads: Road[]) {
  const junctions = new Map<string, Edge[]>(),
    grid = new Map<number, Edge[]>()
  function at(x: number, z: number) {
    const key = Math.round(x * 5) + ',' + Math.round(z * 5)
    let list = junctions.get(key)
    if (!list) junctions.set(key, (list = []))
    return list
  }
  const edges: Edge[] = []
  for (const road of roads) {
    for (let j = 1; j < road.p.length; j++) {
      const [x, z] = road.p[j - 1],
        [X, Z] = road.p[j],
        len = Math.hypot(X - x, Z - z)
      if (!(len > 0.23)) continue
      const dx = (X - x) / len,
        dz = (Z - z) / len
      const f = { x, z, dx, dz, len, road, next: at(X, Z) } as Edge
      const r: Edge = {
        x: X,
        z: Z,
        dx: -dx,
        dz: -dz,
        len,
        road,
        next: at(x, z),
        back: f,
        reverse: true,
      }
      f.back = r
      f.signal = signalFor(road, X, Z, dx, dz)
      r.signal = signalFor(road, x, z, -dx, -dz)
      edges.push(f)
      f.next.push(r)
      r.next.push(f)
      const count = Math.ceil(len / (cell * 0.5))
      let previous = NaN
      for (let k = 0; k <= count; k++) {
        const key = hash(x + ((X - x) * k) / count, z + ((Z - z) * k) / count)
        if (previous === key) continue
        let list = grid.get(key)
        if (!list) grid.set(key, (list = []))
        list.push(f)
        previous = key
      }
    }
  }
  // The playable surface is still flat. Route background traffic around the
  // lower segment of a grade separation, never laterally across a bridge deck.
  const decks = edges.filter(bridgeDeck)
  const approaches = new Set<Road>()
  for (const d of decks) {
    for (const e of [...d.next, ...d.back.next]) {
      if (e.road.n === '大桥北路' || e.road.n === '大桥路') approaches.add(e.road)
    }
  }
  for (const e of edges) {
    if (approaches.has(e.road)) e.divided = e.back.divided = true
    if (e.road.b) continue
    for (const d of decks) {
      const det = e.dx * d.dz - e.dz * d.dx
      if (Math.abs(det) < 0.01) continue
      const dx = d.x - e.x,
        dz = d.z - e.z
      const along = (dx * d.dz - dz * d.dx) / det
      const over = (dx * e.dz - dz * e.dx) / det
      if (along >= -0.01 && along <= e.len + 0.01 && over > 0.25 && over < d.len - 0.25) {
        e.underDeck = e.back.underDeck = true
        break
      }
    }
  }
  function closest(p: Player) {
    const result: { edge: Edge; dist: number; along: number }[] = []
    const seen = new Set<Edge>()
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const row = grid.get(hash(p.x + cell * i, p.z + cell * j))
        if (!row) continue
        for (const edge of row) {
          if (seen.has(edge)) continue
          seen.add(edge)
          const dx = p.x - edge.x,
            dz = p.z - edge.z,
            along = clamp(dx * edge.dx + dz * edge.dz, 0, edge.len)
          const dist = Math.hypot(dx - edge.dx * along, dz - edge.dz * along)
          if (dist < 110) result.push({ edge, dist, along })
        }
      }
    return result.sort((a, b) => a.dist - b.dist)
  }
  return closest
}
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
  const nearby = makeGraph(roads),
    random = rng(124816)
  const obstacles: Disc[] = [],
    customers: Disc[] = []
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
      for (const { point } of shape) point.x = point.z = 1e6
    }
    function transform(x: number, z: number) {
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
        const free = (p: Disc) =>
          Math.hypot(x - p.x, z - p.z) > axle + radius + p.r + (walk ? 1.27 : 4.42)
        if (!obstacles.every(free) || (player.parked && !player.parked.every(free))) continue
        edge = e
        next = path
        at = s
        offset = homeLane = lateral
        heading = yaw(e.dx, e.dz)
        v = cruise * 0.81
        wait = blocked = 0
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
      for (const p of obstacles) {
        if (p === shape[0].point || p === shape[1]?.point || p === shape[2]?.point) continue
        avoid(p)
      }
      const braking = desired < v - 0.236 || desired < 0.05
      v += clamp(desired - v, -dt * (car ? 6.47 : 4.12), dt * (car ? 2.12 : 1.94))
      if (jam) v = 0
      const lateralStep = clamp(goal - offset, -dt * 0.97, dt * 0.97)
      const forward = v * dt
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
        fraction = len < 0.00001 ? 0 : Math.min(1, (forward + Math.abs(lateralStep)) / len)
      let nx = x + (tx - x) * fraction,
        nz = z + (tz - z) * fraction
      let nextHeading = desired > 0 && len > 0.004 ? yaw(tx - x, tz - z) : yaw(e.dx, e.dz)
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
      if (!hit)
        for (const p of obstacles) {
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
        human?.update(t + id * 0.65, v, false, player.rain)
        vehicle?.update(dist, v, steer, braking, true, false, dusk)
        lastAnimation = t
      }
    }
    return update
  }
  const residents = jobs.map((_, id) => agent(id, 'walk'))
  const cars = [12, 13, 14, 15].map((id) => agent(id, 'car'))
  const bikes = [16, 17].map((id) => agent(id, 'bike'))
  const steps = [...residents, ...cars, ...bikes]
  function update(t: number, dt: number, dusk: boolean, player: Player, served: number) {
    if (Math.hypot(player.x - lastX, player.z - lastZ) > 19) {
      initialized = Number.isFinite(lastX) && Math.hypot(player.x - lastX, player.z - lastZ) < 102
      candidates = nearby(player)
      lastX = player.x
      lastZ = player.z
    }
    avatar.x = player.x
    avatar.z = player.z
    avatar.r = player.r ?? 0.34
    for (const step of steps) step(t, Math.min(0.1, Math.max(dt, 0)), dusk, player, served > prior)
    prior = served
    initialized = true
  }
  return { obstacles, customers, update }
}
