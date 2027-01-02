import * as T from 'three'
import { rig } from '../vehicles/person'
import { contact } from '../vehicles/geometry'
import type { Pose } from '../save/game'
import { local, type Network } from './network'
import { distance, type Platform } from './busRoute'
import { dwell, type Coach, type Service } from './busService'
import { throughSeats, exchangeSeats, cabinSeats } from './busSeats'
import type { CabinPose } from './busCabin'

// Seats in busModel, counting from the back. The two long-distance travellers
// remain in their seats while three seats near the doors turn over independently.
const seats = exchangeSeats.map((id) => {
  const seat = cabinSeats.find((s) => s.id === id)!
  return [seat.x, seat.z]
})
const floor = 0.7285,
  stepSeconds = 0.348
const mod = (n: number, m: number) => ((n % m) + m) % m
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number) => T.MathUtils.smoothstep(x, 0, 1)
const front = 3.185,
  rear = -0.85,
  right = Math.PI / 2

// The coach may be culled or its mesh reused while it circles the city.
// Reconstruct the same passenger and destination from travelled distance,
// including the visit immediately before the start of the route.
function visit(b: Coach) {
  const { length, stops } = b.route
  const laps = Math.ceil((b.travel - b.m - 1e-5) / length)
  return laps * stops.length + stops.findLastIndex((stop) => stop.at <= b.m)
}
export type Mark = [x: number, z: number, heading: number, height?: number]
const entering = seats.map(([x, z], slot) => {
  const face = z > 0 ? Math.PI : 0
  const marks: Mark[] = [
    [3.32, 2.67, 0],
    [3.27, 2.23, 0],
    [front, 1.844, 0],
    [front, 1.446, 0, 0.283],
    [front, 1.234, 0, 0.502],
    [front, 0.941, 0, floor],
    [3.09, 0.55, 0.28, floor],
    [2.91, 0.181, 1.14, floor],
    [2.552, 0.012, right, floor],
  ]
  for (let u = 2.09; u > x + 0.28; u -= 0.46) marks.push([u, 0, right, floor])
  marks.push(
    [x + 0.112, 0, right, floor],
    [x + 0.11, z * 0.46, face, floor],
    [x + 0.12, z * 0.884, face, floor],
    [x + 0.1, z, -right, floor],
  )
  if (slot === 2) marks.unshift([3.31, 3.59, 0], [3.31, 3.12, 0])
  return marks
})
const leaving = seats.map(([x, z]) => {
  const face = z < 0 ? -Math.PI : 0
  const marks: Mark[] = [
    [x + 0.1, z, -right, floor],
    [x + 0.11, z * 0.67, face, floor],
    [x + 0.097, z * 0.21, face, floor],
  ]
  if (x > 0) for (let u = 0.79; u > -0.7; u -= 0.443) marks.push([u, 0, right, floor])
  marks.push(
    [rear, 0.142, -Math.PI, floor],
    [rear, 0.55, -Math.PI, floor],
    [rear, 0.899, -Math.PI, floor],
    [rear, 1.189, -Math.PI, 0.502],
    [rear, 1.445, -Math.PI, 0.283],
    [rear, 1.84, -Math.PI],
    [rear - 0.08, 2.252, 2.82],
    [rear - 0.333, 2.512, 1.987],
  )
  return marks
})
function boardingStep(t: number, slot: number) {
  return (t - (slot === 2 ? 2.65 : 1.18)) / stepSeconds
}
function exitStep(t: number, slot: number) {
  return (t - (slot === 2 ? 2.355 : 0.822)) / stepSeconds
}
// The last incoming passenger must be out of the aisle before the player
// can cross it in the opposite direction or move between window seats.
export function aisleClearAt(b: Coach) {
  const first = mod(visit(b), 2)
  return Math.max(
    ...(first ? [1] : [0, 2]).map(
      (slot) => (entering[slot].length - 1 - boardingStep(0, slot)) * stepSeconds,
    ),
  )
}
// Last resident's threshold crossing during this visit. The player queues
// behind them, whichever pair of seats changes at the stop.
export function lastCrossing(b: Coach, exit: boolean) {
  const first = mod(visit(b), 2)
  const slot = first === Number(exit) ? 2 : first
  const path = exit ? leaving[slot] : entering[slot]
  const i = path.findIndex((p) => (exit ? p[1] > 1.18 : p[1] < 1.24))
  const start = -(exit ? exitStep(0, slot) : boardingStep(0, slot))
  return (start + i + 0.34) * stepSeconds
}
// At the door both feet face either directly in or directly out. Count
// a passenger when the midpoint between their feet crosses the glass.
function inside(lane: Mark[], q: number) {
  const k = Math.floor(q)
  const z = (i: number) => lane[Math.max(0, Math.min(i, lane.length - 1))][1]
  return (z(k) + mix(z(k - 1), z(k + 1), ease(q - k))) / 2 < 1.193
}
export function onboard(bus: Coach) {
  const v = visit(bus),
    first = mod(v, 2)
  const t = bus.stop ? dwell - bus.remain : dwell
  let count = throughSeats.length + 1
  if (inside(leaving[first], exitStep(t, first))) count++
  if (first === 1 && inside(leaving[2], exitStep(t, 2))) count++
  if (inside(entering[first], boardingStep(t, first))) count++
  if (first === 0 && inside(entering[2], boardingStep(t, 2))) count++
  return count
}

type Person = ReturnType<typeof rig>
type Call = { bus: Coach; frame: Pose; v: number; time: number; stop: Platform }
type Phase =
  'waiting' | 'boarding' | 'seated' | 'alighting' | 'walking' | 'approaching' | 'changing' | 'standing'
const grip = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, Math.PI / 2, 0))
function foot(marks: Mark[], i: number, exiting: boolean): Mark {
  if (i <= 0) return marks[0]
  if (i < marks.length) return marks[i]
  if (!exiting) return marks[marks.length - 1]
  return [rear - 0.333 - (i - marks.length + 1) * 0.475, 2.55, right]
}
// Marks are successive footfalls. Lock one foot at the current contact
// while its partner clears the stair edge and lands one contact ahead.
function stride(marks: Mark[], step: number, exiting: boolean, side: number, ground: number) {
  const k = Math.floor(step),
    swing = mod(k, 2) === (side > 0 ? 1 : 0)
  const a = foot(marks, swing ? k - 1 : k, exiting),
    b = foot(marks, swing ? k + 1 : k, exiting)
  const t = swing ? step - k : 0,
    f = ease(t)
  const y0 = a[3] ?? ground,
    y1 = b[3] ?? ground
  const height = mix(y0, y1, ease((t - (y1 > y0 ? 0 : 0.35)) / 0.65))
  const lateral = (p: Mark) => [
    p[0] + side * 0.088 * Math.cos(p[2]),
    p[1] - side * 0.088 * Math.sin(p[2]),
  ]
  const [x0, z0] = lateral(a),
    [x1, z1] = lateral(b)
  const lift = Math.min(1, Math.hypot(x1 - x0, z1 - z0) * 5) * Math.sin(Math.PI * t)
  return { x: mix(x0, x1, f), z: mix(z0, z1, f), height, y: height + lift * 0.113, lift }
}
export function posePassenger(
  rider: Person,
  net: Network,
  frame: Pose,
  slot: number,
  step: number,
  exiting: boolean,
  clock: number,
  phase: Phase,
  track?: Mark[],
  cabin?: CabinPose,
) {
  const lane = track ?? (exiting ? leaving[slot] : entering[slot])
  const sit =
    cabin?.sit ??
    (phase === 'approaching' ? 0 : exiting ? ease(-step / 1.93) : ease((step - lane.length) / 1.96))
  const q = Math.max(0, step)
  const k = Math.floor(q),
    a = foot(lane, k, exiting),
    b = foot(lane, k + 1, exiting)
  const heading = a[2] + Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2])) * ease(q - k)
  const y = 0.042 + Math.max(0, Math.min(0.118, (66 - distance(net.sites.station, frame)) * 0.01))
  const pavement = local(frame.x, frame.z, frame.a, a[0], a[1])
  const ground =
    foot(lane, k - 1, exiting)[3] !== undefined && a[3] !== undefined && b[3] !== undefined
      ? 0
      : net.y(pavement.x, pavement.z) - y
  const l = stride(lane, q, exiting, -1, ground),
    r = stride(lane, q, exiting, 1, ground)
  const x = (l.x + r.x) / 2 - 0.1 * sit,
    z = (l.z + r.z) / 2,
    h = (l.height + r.height) / 2
  const p = local(frame.x, frame.z, frame.a, x, z)
  rider.root.position.set(p.x, y + h, p.z)
  rider.root.rotation.y = frame.a + heading
  const c = Math.cos(heading),
    s = Math.sin(heading)
  const walk = Math.min(1, Math.max(0, Math.hypot(l.x - r.x, l.z - r.z) - 0.176) * 2.4) * (1 - sit)
  const waving = Math.sin(clock * 1.7)
  const hips = mix(
    0.877 + 0.003 * waving - 0.053 * walk - 0.27 * Math.abs(l.height - r.height),
    0.5615,
    sit,
  )
  const rail = (cabin?.rail?.x ?? (exiting ? rear + 0.414 : front - 0.414)) - x,
    depth = (cabin?.rail ? -0.479 : 1.029) - z
  const holding =
    cabin?.rail?.amount ??
    ease((z - 0.57) / 0.29) * ease((1.746 - z) / 0.42) * (Math.abs(rail) < 0.54 ? 1 : 0)
  const shadow = rider.root.getObjectByName('接触影')!
  shadow.visible = z > 1.75 || z < 0.83
  rider.pose(
    [0, hips, 0],
    0.032 + walk * 0.065 + 0.47 * sit * (1 - sit),
    0.109 * Math.sin(clock * 0.89),
    (side) => {
      const f = side < 0 ? l : r
      const dx = f.x - x,
        dz = f.z - z
      const ankle = mix(dx * s + dz * c, -0.394, sit)
      const grasp = side < 0 ? holding : 0
      const palmX = mix(mix(side * 0.244, side * 0.149, sit), rail * c - depth * s, grasp)
      const palmZ = mix(mix(-0.096 - ankle * 0.64, -0.252, sit), rail * s + depth * c, grasp)
      return [
        [mix(dx * c - dz * s, side * 0.11, sit), mix(0.08 + f.y - h, 0.1105, sit), ankle],
        [palmX, mix(mix(hips - 0.092, 0.6385, sit), cabin?.rail ? 1.461 : 1.16, grasp), palmZ],
        0.042 * sit - 0.142 * f.lift,
        grasp > 0.76 ? grip : undefined,
      ]
    },
    clock,
    walk * 0.082 * Math.sin(Math.PI * q),
  )
  return { x, z, y: y + h, sit, heading, walk, hips }
}

// Sample a short strip of the pavement once per stop. The same static
// clearance query as the player keeps the footprints clear of lamp posts,
// tree trunks and street furniture. A blocked strip ends the local walk.
function pavementPaths(sim: Service, frame: Pose, stop: Platform) {
  const pole = local(stop.pos.x, stop.pos.z, stop.pos.a, 1.75, -0.23)
  function extend(origin: Mark, dir: number, n: number) {
    const result: Mark[] = []
    let [x, z] = origin
    for (let j = 0; j < n; j++) {
      const options = [0, 0.24, -0.24, 0.455, -0.455]
        .map((d) => z + d)
        .sort((a, b) => Math.abs(a - origin[1]) - Math.abs(b - origin[1]))
      const next = options.find((v) => {
        if (v < 2 || v > 4.45) return false
        for (const u of [0.5, 1, 1.45]) {
          const p = local(frame.x, frame.z, frame.a, x + 0.469 * dir * u, v)
          if (!sim.clear(p.x, p.z, 0.31) || distance(p, pole) < 0.63) return false
        }
        return true
      })
      if (next === undefined) break
      x += dir * 0.469
      result.push([x, next, right + Math.atan2((next - z) * dir, 0.469)])
      z = next
    }
    return result
  }
  // A bus shelter support or a lamp may sit almost opposite the rear
  // door. Step past the post before turning along the sidewalk.
  let beyond: Mark[] = []
  for (const shift of [0, 0.42, -0.42, 0.7, -0.7]) {
    const ramp: Mark[] = [
      [rear + shift * 0.65, 2.235, -Math.PI + shift],
      [rear + shift, 2.653, -Math.PI],
      [rear + shift, 3.07, 2.96],
      [rear + shift - 0.172, 3.476, 2.29],
    ]
    if (
      ramp.some(([x, z]) => {
        const p = local(frame.x, frame.z, frame.a, x, z)
        return !sim.clear(p.x, p.z, 0.31)
      })
    )
      continue
    const walk = ramp.concat(extend(ramp.at(-1)!, -1, 54))
    if (walk.length > beyond.length) beyond = walk
    if (beyond.length > 42) break
  }
  if (!beyond.length) beyond = leaving[0].slice(-2).concat(extend([rear - 0.333, 2.512, right], -1, 54))
  const fromStreet = extend([3.31, 3.59, right], 1, 35).reverse()
  const approach = fromStreet.concat([[3.31, 3.59, 0.36], [3.31, 3.12, 0], entering[0][0]])
  return {
    exit: leaving.map((t) => t.slice(0, -2).concat(beyond)),
    approach: [approach, approach, fromStreet.concat([entering[2][0]])],
  }
}

export function passengerScene(net: Network, town: T.Group, sim: Service) {
  const group = new T.Group()
  group.name = '公交乘客'
  town.add(group)
  const pool = new Map<number, Person[]>()
  const recent = new Set<Call>()
  const lastVisit = new Map<Platform, number>()
  // Record each actual arrival, even when a fast-forward spans an entire
  // stop between frames or two adjacent stops share the same coach.
  sim.attachStopListener((bus, stop, time) => {
    recent.add({ bus, stop, time, v: visit(bus), frame: { x: bus.x, z: bus.z, a: bus.a } })
    lastVisit.set(stop, time)
  })
  const paths = new Map<Platform, ReturnType<typeof pavementPaths>>()
  for (const route of sim.routes)
    for (const stop of route.stops) paths.set(stop, pavementPaths(sim, route.pose(stop.at), stop))
  const seeds = [11, 14, 17, 19, 22, 25, 28, 31, 32, 38]
  function rider(
    bus: Coach,
    v: number,
    slot: number,
    phase: Phase,
    frame: Pose,
    step: number,
    exiting = false,
    track?: Mark[],
    opacity = 1,
  ) {
    const seed = seeds[mod(bus.index * 3 + v + (slot === 2 ? 5 : 0), seeds.length)]
    const row = pool.get(seed) ?? []
    let person = row.find((o) => !o.root.visible)
    if (!person) {
      person = rig(seed, 'resident')
      person.mesh.material = (person.mesh.material as T.Material).clone()
      contact(person.root, 0, 0, 0.33, 0.28).name = '接触影'
      row.push(person)
      pool.set(seed, row)
      group.add(person.root)
    }
    const actor = person.root
    actor.visible = true
    actor.name = bus.index + '-' + v + '-' + slot
    actor.userData = { coach: bus.index, slot, phase, seed }
    const mat = person.mesh.material as T.Material
    mat.opacity = opacity
    mat.transparent = opacity < 1
    posePassenger(person, net, frame, slot, step, exiting, sim.elapsed + seed, phase, track)
  }
  function exchange(bus: Coach, v: number, frame: Pose, t: number) {
    const first = mod(v, 2)
    for (const slot of first === 0 ? [first, 2] : [first]) {
      const step = boardingStep(t, slot)
      rider(
        bus,
        v,
        slot,
        step <= 0 ? 'waiting' : step >= entering[slot].length + 1.96 ? 'seated' : 'boarding',
        frame,
        step,
      )
    }
  }
  return (observer: Pose) => {
    for (const child of group.children) child.visible = false
    for (const bus of sim.fleet) {
      if (distance(bus, observer) > 62) continue
      const v = visit(bus)
      exchange(bus, v, bus, bus.stop ? dwell - bus.remain : dwell)
      rider(bus, v - 1, mod(v - 1, 2), 'seated', bus, 100)
    }
    for (const previous of recent) {
      const { stop, bus, v, frame } = previous
      const t = sim.elapsed - previous.time
      if (t > 29) recent.delete(previous)
      else if (distance(observer, stop.pos) < 65) {
        const first = mod(v, 2)
        for (const slot of first === 1 ? [1, 2] : [0]) {
          const step = exitStep(t, slot)
          const track = paths.get(stop)!.exit[slot]
          if (step >= track.length - 1) continue
          rider(
            bus,
            slot === 2 ? v - 1 : v - 2,
            slot,
            step < -1.93 ? 'seated' : step < leaving[slot].length - 3 ? 'alighting' : 'walking',
            frame,
            step,
            true,
            track,
            ease((track.length - 1 - step) / 3),
          )
        }
      }
    }
    for (const route of sim.routes)
      for (const stop of route.stops) {
        if (distance(observer, stop.pos) > 56) continue
        const bus = sim.approaching(route, stop)
        if (bus.stop === stop) continue
        const last = visit(bus)
        const v = last + 1 + mod(route.stops.indexOf(stop) - last - 1, route.stops.length)
        const frame = route.pose(stop.at)
        const since = sim.elapsed - (lastVisit.get(stop) ?? -Infinity) - dwell
        const first = mod(v, 2)
        for (const slot of first === 0 ? [first, 2] : [first]) {
          const track = paths.get(stop)!.approach[slot]
          const step = (since - (slot === 2 ? 1.64 : 0)) / stepSeconds
          if (step <= 0) continue
          if (step < track.length)
            rider(bus, v, slot, 'approaching', frame, step, false, track, ease(step / 3))
          else rider(bus, v, slot, 'waiting', frame, 0)
        }
      }
  }
}
