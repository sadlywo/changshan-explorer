import * as T from 'three'
import { rig } from '../vehicles/person'
import { contact } from '../vehicles/geometry'
import { visitorSeed } from './studioPrint'
import { aisleClearAt, posePassenger, lastCrossing, type Mark } from './busPassengers'
import { aisle, busCabin, fromWindow, type Origin } from './busCabin'
import { firstSeat, floor } from './busSeats'
import { dwell, type Coach, type Service } from './busService'
import { local, type Network } from './network'
import { distance } from './busRoute'
import type { Pose, State } from '../save/game'
import type { follow } from '../player/camera'
import type { makeDrive } from '../player/move'

type Drive = Awaited<ReturnType<typeof makeDrive>>['state']
type Camera = ReturnType<typeof follow>
const right = Math.PI / 2,
  front = 3.185,
  rear = -0.85
// Right window seat immediately in front of the rear doors. The adjacent
// seat is reserved for the rotating NPC, not shared with the player.
const sit: Mark = [firstSeat.x + 0.1, firstSeat.z, -right, floor]
const approach: Mark[] = [
  [front, 1.844, 0],
  [front, 1.446, 0, 0.283],
  [front, 1.234, 0, 0.502],
  [front, 0.941, 0, floor],
  [3.09, 0.55, 0.28, floor],
  [2.91, 0.181, 1.14, floor],
  [2.552, 0.012, right, floor],
  [2.09, 0, right, floor],
  [1.63, 0, right, floor],
  [1.17, 0, right, floor],
  [0.71, 0, right, floor],
  [0.31, 0.03, 1.95, floor],
  [0.295, 0.38, 2.76, floor],
  [0.29, 0.718, 3.49, floor],
  sit,
]
const exit: Mark[] = [
  sit,
  [0.295, 0.55, -0.56, floor],
  [0.236, 0.171, 0.05, floor],
  [-0.103, 0.011, 1.23, floor],
  [-0.554, 0.023, 1.88, floor],
  [rear, 0.142, 2.661, floor],
  [rear, 0.55, Math.PI, floor],
  [rear, 0.899, Math.PI, floor],
  [rear, 1.189, Math.PI, 0.502],
  [rear, 1.445, Math.PI, 0.283],
  [rear, 1.84, Math.PI],
]
const ease = (n: number) => T.MathUtils.smoothstep(n, 0, 1)
const mix = (from: number, to: number, n: number) => from + (to - from) * n
const angle = (from: number, to: number, n: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * n
function relative(b: Pose, p: Pose) {
  const x = p.x - b.x,
    z = p.z - b.z
  return {
    x: x * Math.cos(b.a) - z * Math.sin(b.a),
    z: x * Math.sin(b.a) + z * Math.cos(b.a),
    a: p.a - b.a,
  }
}
function pavement(p: Pose, b: Pose, out: boolean) {
  const point = relative(b, p)
  const nearZ = out ? 2.222 : 2.229
  const nearX = out ? rear : 3.122
  // At the far edge of the interaction circle one can approach from the
  // street. Go around the nose instead of passing through the windscreen.
  const marks: Mark[] = [[nearX, nearZ, out ? Math.PI : 0]]
  function extend(x: number, z: number) {
    const [x0, z0, a] = marks.at(-1)!
    const n = Math.max(1, Math.ceil(Math.hypot(x - x0, z - z0) / 0.476))
    const heading = Math.atan2(x - x0, z - z0) + (out ? Math.PI : 0)
    for (let i = 1; i <= n; i++) {
      const u = i / n
      marks.push([mix(x0, x, u), mix(z0, z, u), angle(a, heading, ease(u * 2))])
    }
  }
  if (!out && point.z < 1.55) {
    extend(4.72, 1.83)
    extend(4.72, Math.min(point.z, point.x > 4.34 ? 1.6 : -1.76))
  }
  extend(point.x, point.z)
  if (out) {
    // End with both feet together and the same heading as free walking.
    const last = marks.at(-1)!
    marks.push([last[0], last[1], point.a], [last[0], last[1], point.a])
  } else {
    marks.reverse()
    marks.unshift([point.x, point.z, point.a])
  }
  return marks
}
type Trip = {
  bus: Coach
  frame: Pose
  point: Pose
  out: boolean
  marks: Mark[]
  door: number
  start: number
  began: number
  stride: number
  look: number
  pitch: number
  origin?: Origin
}
export function busTraveller(net: Network, sim: Service, state: State, v: Drive) {
  const cabin = busCabin()
  const rider = rig(visitorSeed, 'commuter')
  const root = rider.root
  root.name = '乘车玩家'
  root.visible = false
  contact(root, 0, 0, 0.33, 0.28).name = '接触影'
  const head = root.getObjectByName('head')!,
    gaze = root.getObjectByName('eyelids')!
  let trip: Trip | undefined
  let view: { eye: number[]; focus: number[]; fov: number } | undefined
  function reset() {
    if (trip?.bus.doorHold) trip.bus.doorHold = 0
    trip = undefined
    cabin.reset()
    document.body.classList.remove('bus-alighting')
    root.visible = false
    view = undefined
  }
  function begin(bus: Coach, point: Pose, look: number, pitch: number, out: boolean, origin?: Origin) {
    document.body.classList.toggle('bus-alighting', out)
    const footway = pavement(point, bus, out)
    let route = exit
    if (origin) {
      route = fromWindow(origin)
      aisle(route, rear)
      route.push(...exit.slice(5))
    }
    const marks = out ? route.concat(footway) : footway.concat(approach)
    const door = out ? route.length - 3 : footway.length + 2
    const stride = 0.314
    const protect = out ? Math.max(2 * (origin?.sit ?? 1), origin?.rail?.amount ?? 0) : 0
    const earliest = lastCrossing(bus, out) + 1.23 - (dwell - bus.remain)
    const delay = Math.max(
      0,
      earliest - (door + protect + 0.34) * stride,
      origin ? aisleClearAt(bus) - (dwell - bus.remain) : 0,
    )
    // Keep the doors interlocked even when E is pressed in the final
    // second of dwell. Only the time needed to clear the steps is added.
    const reserve = delay + (door + protect + 3.3) * stride + 0.61
    if (reserve > bus.remain) bus.doorHold = reserve
    trip = {
      bus,
      point: { ...point },
      frame: { x: bus.x, z: bus.z, a: bus.a },
      marks,
      door,
      stride,
      start: sim.elapsed + delay + protect * stride,
      began: sim.elapsed,
      out,
      origin,
      look,
      pitch,
    }
    update()
  }
  function ready() {
    return !!trip && !trip.out && (sim.elapsed - trip.start) / trip.stride >= trip.marks.length + 1.96
  }
  function advance() {
    if (trip && ready()) cabin.advance(trip.bus, sim.elapsed)
  }
  function update() {
    const t = trip
    if (!t) return
    const { bus, out, marks, door, point, stride } = t
    const q = (sim.elapsed - t.start) / stride
    if (
      out &&
      (q >= marks.length - 1 || distance(state.person, point) > 0.02 || state.mode !== 'walk')
    ) {
      reset()
      return
    }
    const frame = out ? t.frame : bus
    advance()
    const position = ready() ? cabin.pose(sim.elapsed) : undefined
    const phase = position?.phase ?? (out ? 'alighting' : q < 0 ? 'waiting' : 'boarding')
    const departing = t.origin && {
      sit: t.origin.sit * ease(-q / Math.max(0.01, 2 * t.origin.sit)),
      rail:
        t.origin.rail && q < 0
          ? { ...t.origin.rail, amount: t.origin.rail.amount * ease(-q) }
          : undefined,
    }
    const body = posePassenger(
      rider,
      net,
      frame,
      0,
      position?.step ?? q,
      out,
      sim.elapsed,
      phase,
      position?.marks ?? marks,
      position?.body ?? departing,
    )
    const { x, z, sit, y } = body
    const third = !v.first
    root.visible = true
    // Keep the player's jacket, hands and knees visible when looking down,
    // without putting a first-person camera inside the skull.
    const size = third ? 1 : 0.0001
    head.scale.setScalar(size)
    gaze.scale.set(size, size * gaze.scale.y, size)
    const offsetLook = 0.418 * sit * Math.sign(z)
    root.userData = {
      coach: bus.index,
      phase,
      step: q,
      door,
      sit,
      x,
      z,
      y,
      seed: visitorSeed,
      heading: body.heading,
      look: offsetLook,
      seat: phase === 'seated' ? cabin.seat?.id : undefined,
      holding: position?.body.rail?.amount,
    }
    if (third) {
      if (phase === 'seated') {
        view = undefined
        return
      }
      const inside = out ? q < door - 2.9 : q > door + 3.8
      if (position || (inside && t.origin)) {
        const eye = local(frame.x, frame.z, frame.a, Math.max(-3.81, x - 2.15), 0.03)
        const focus = local(frame.x, frame.z, frame.a, x + 0.29, z)
        view = { eye: [eye.x, 2.61, eye.z], focus: [focus.x, y + 1.079, focus.z], fov: 77 }
        return
      }
      const focus = local(frame.x, frame.z, frame.a, x, z)
      // Once through the door use an aisle view, so the side panels of
      // the bus never hide the walk to the seat or the start of the exit.
      const eye = inside
        ? local(frame.x, frame.z, frame.a, out ? 1.525 : -1.46, -0.126)
        : local(frame.x, frame.z, frame.a, out ? 1.18 : 1.365, 5.56)
      view = {
        eye: [eye.x, inside ? 2.253 : 1.81, eye.z],
        focus: [focus.x, y + 0.996, focus.z],
        fov: inside ? 68 : 52,
      }
      return
    }
    const onStreet = relative(frame, point).a
    const offset = out ? marks.length - 1 : door
    const seatLook = t.look + (t.origin?.look ?? 0.418)
    const pitch = out ? t.pitch : v.pitch
    let a, tilt, wide
    if (position) {
      a = -right + offsetLook + v.look
      tilt = pitch
      wide = 78
    } else if (!out) {
      const face = ease((q - door + 2.7) / 1.9)
      const turn = ease((q - door + 0.84) / 4.76)
      const window = ease((q - door - 6.12) / 5.94)
      const lower = ease((q - door - 10.21) / 4.74)
      const start = angle(onStreet, -0.19, ease((sim.elapsed - t.began) / 1.11))
      a = angle(start, 0.042, face) + turn * right + window * right + lower * (right + 0.376) + v.look
      tilt = mix(t.pitch, -0.289, ease((q + 1.75) / 3.55))
      tilt = mix(tilt, -0.096, turn)
      tilt = mix(tilt, -0.055, lower) + pitch + 0.055
      wide = mix(62, 78, ease((q + 1) / 4))
    } else {
      const aisle = ease((q + (t.origin ? 0 : 1.95)) / Math.min(4.95, door - 2)),
        doorway = ease((q - door + 5.85) / 4.9),
        returning = ease((q - door - 1.36) / Math.max(1, offset - door - 0.75))
      a = angle(-right + seatLook, t.origin && t.origin.x < rear ? -right : 1.09, aisle)
      a = angle(a, Math.PI, doorway)
      a = angle(a, onStreet, returning) + (state.person.a - point.a)
      tilt = mix(pitch, -0.215, aisle)
      tilt = mix(tilt, -0.364, doorway)
      tilt = mix(tilt, 0, returning) + v.pitch
      wide = mix(78, 62, returning)
    }
    const lean = 0.145 * sit
    tilt = T.MathUtils.clamp(tilt, -1.16, 1.1)
    const eye = local(frame.x, frame.z, frame.a, x + lean, z - 0.14 * sit * Math.sign(z))
    const bob = state.smooth ? 0 : body.walk * 0.023
    const h = y + 1.65 - 0.334 * sit - bob
    view = {
      eye: [eye.x, h, eye.z],
      focus: [eye.x - Math.sin(frame.a + a), h + Math.tan(tilt), eye.z - Math.cos(frame.a + a)],
      fov: wide,
    }
  }
  return {
    root,
    cabin,
    ready,
    advance,
    holdUntilSeated() {
      if (!trip || trip.out) return
      const finish = trip.start + (trip.marks.length + 1.96) * trip.stride
      trip.bus.doorHold = Math.max(trip.bus.doorHold ?? 0, finish - sim.elapsed + 0.66)
    },
    departure(): Origin | undefined {
      advance()
      if (!ready() || (cabin.seat === firstSeat && !cabin.moving)) return
      update()
      const { x, z, sit, heading, look } = root.userData
      return { x, z, sit, heading, look, rail: cabin.pose(sim.elapsed).body.rail }
    },
    reset,
    update,
    get exiting() {
      return !!trip?.out
    },
    get view() {
      return view
    },
    get waiting() {
      return !!trip && !trip.out && sim.elapsed < trip.start
    },
    get beforeSteps() {
      return !!trip && !trip.out && (sim.elapsed - trip.start) / trip.stride < trip.door - 1.3
    },
    get boarding() {
      return !!trip && !trip.out && (sim.elapsed - trip.start) / trip.stride < trip.marks.length + 1.96
    },
    enter: (b: Coach, p: Pose, pitch: number) => begin(b, p, 0, pitch, false),
    leave: (b: Coach, p: Pose, look: number, pitch: number, origin?: Origin) =>
      begin(b, p, look, pitch, true, origin),
    camera: (cam: Camera) => {
      if (!view) return false
      cam.set(view.eye, view.focus, view.fov)
      return true
    },
  }
}
export type Traveller = ReturnType<typeof busTraveller>
