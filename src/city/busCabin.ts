import { dwell, nextStop, type Coach } from './busService'
import { aisleClearAt, type Mark } from './busPassengers'
import { firstSeat, floor, handholds, openSeats, type CabinSeat } from './busSeats'

const fore = -Math.PI / 2,
  rear = -3.35,
  front = 2.19,
  refuge = -1.78
const stride = 0.29
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const ease = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

export type CabinPose = { sit: number; rail?: { x: number; amount: number } }
export type Origin = CabinPose & { x: number; z: number; heading: number; look: number }
type Shift = {
  from?: CabinSeat
  to?: CabinSeat
  marks: Mark[]
  start: number
  rail?: CabinPose['rail']
}
function mark(x: number, z = 0, a = fore): Mark {
  return [x, z, a, floor]
}
export function aisle(path: Mark[], x: number) {
  const [from, z] = path.at(-1)!
  const n = Math.ceil(Math.abs(x - from) / 0.444)
  for (let i = 1; i <= n; i++)
    path.push(mark(from + ((x - from) * i) / n, z * (1 - i / n), from < x ? fore : -fore))
}
export function fromWindow(p: Pick<Origin, 'x' | 'z' | 'heading' | 'sit'>) {
  const x = p.x + 0.1 * p.sit,
    face = p.z > 0 ? 0 : Math.PI
  const marks = [mark(x, p.z, p.heading)]
  if (Math.abs(p.z) > 0.18) {
    if (Math.abs(p.z) > 0.58) marks.push(mark(x, p.z * 0.64, face))
    marks.push(mark(x, 0, face))
  }
  return marks
}
export function busCabin() {
  let seat: CabinSeat | undefined = firstSeat
  let shift: Shift | undefined
  let x = seat.x + 0.1,
    z = 0,
    speed = 0,
    hand = 0,
    side = 0,
    yielding = false,
    last = 0
  function reset() {
    seat = firstSeat
    shift = undefined
    x = seat.x + 0.1
    z = speed = side = hand = last = 0
    yielding = false
  }
  function change(to: CabinSeat | undefined, t: number) {
    const marks = seat ? fromWindow({ ...seat, heading: fore, sit: 1 }) : [mark(x, z)]
    if (to) {
      aisle(marks, to.x + 0.1)
      const face = to.z > 0 ? Math.PI : 0
      marks.push(
        mark(to.x + 0.1, to.z * 0.46, face),
        mark(to.x + 0.1, to.z * 0.868, face),
        mark(to.x + 0.1, to.z),
      )
    } else {
      marks.push(mark(x))
    }
    shift = {
      from: seat,
      to,
      marks,
      start: t + (seat ? 0.59 : stride * hand),
      rail: hand ? grip() : undefined,
    }
    side = hand = speed = 0
  }
  function advance(bus: Coach, time: number) {
    if (shift && time >= shift.start + stride * shift.marks.length + (shift.to ? 0.62 : 0)) {
      seat = shift.to
      x = shift.marks.at(-1)![0]
      z = 0
      shift = undefined
    }
    // Leave the front-to-rear exchange path free at the stop. A person
    // standing at the very front needs about three seconds to move back.
    yielding = bus.stop
      ? dwell - bus.remain < aisleClearAt(bus)
      : bus.route.wrap(nextStop(bus).at - bus.m) < 74
    // This automatic step runs on the same clock as the passengers even
    // in accelerated travel. Manual inputs run at the ordinary walk rate.
    if (yielding && !shift && !seat && x > refuge && time > last) {
      const dt = Math.min(0.1, time - last)
      speed += clamp(-1.42 - speed, -dt * 5.4, dt * 5.4)
      x = clamp(x + speed * dt, refuge, front)
      hand = Math.max(0, hand - dt * 6)
      if (x === refuge) speed = 0
    }
    last = time
  }
  function nearest() {
    const seats = side ? openSeats.filter((s) => s.z * side > 0) : openSeats
    return seats.reduce((a, b) => (Math.abs(a.x + 0.1 - x) < Math.abs(b.x + 0.1 - x) ? a : b))
  }
  function grip() {
    const u = handholds.reduce((a, b) => (Math.abs(a - x) < Math.abs(b - x) ? a : b))
    return { x: u, amount: ease(hand) }
  }
  function select(id: number, time: number) {
    const to = openSeats.find((s) => s.id === id)
    if (shift || yielding || (id !== 0 && !to) || to === seat) return false
    change(to, time)
    return true
  }
  function move(dt: number, forward: number, right: number) {
    if (seat || shift || (yielding && x > refuge)) return
    if (Math.abs(right) > 0.34) side = Math.sign(right)
    // A shoulder-width corridor bounded by the rails, end wall, driver
    // and ticket reader. The side axis also indicates the preferred seat.
    const space = forward > 0 ? (yielding ? refuge : front) - x : x - rear
    const target = forward * Math.min(1.22, Math.sqrt(10.8 * Math.max(0, space)))
    speed += clamp(target - speed, -dt * 5.4, dt * 5.4)
    const next = clamp(x + speed * dt, rear, yielding ? refuge : front)
    if (next === x) speed = 0
    x = next
    z += clamp(0.099 * right - z, -dt * 0.46, dt * 0.46)
    hand += clamp((Math.abs(speed) < 0.04 ? 1 : 0) - hand, -dt * 6, dt * 3)
  }
  function pose(time: number): {
    phase: 'seated' | 'changing' | 'standing' | 'walking'
    marks: Mark[]
    step: number
    body: CabinPose
  } {
    if (shift) {
      const { marks, start, from, to } = shift
      const step = (time - start) / stride
      const sit =
        from && step < 0
          ? ease((start - time) / 0.59)
          : to
            ? ease((time - start - marks.length * stride) / 0.62)
            : 0
      const rail =
        shift.rail && step < 0 ? { ...shift.rail, amount: shift.rail.amount * ease(-step) } : undefined
      return { phase: 'changing', marks, step, body: { sit, rail } }
    }
    if (seat) return { phase: 'seated', marks: [mark(seat.x + 0.1, seat.z)], step: 0, body: { sit: 1 } }
    // Alternating support feet use distance along the aisle. Walking
    // backwards retraces the same contacts instead of skating in place.
    const step = 2 + ((((x / 0.37) % 2) + 2) % 2)
    const k = Math.floor(step)
    const length = 0.37 * ease(Math.abs(speed) / 1.15)
    // The hips are halfway between the planted and swinging feet.
    const marks = Array.from({ length: 6 }, (_, i) =>
      mark(x + (i - k + 0.5 - ease(step - k)) * length, z),
    )
    const body: CabinPose = { sit: 0, rail: grip() }
    return { phase: Math.abs(speed) > 0.04 ? 'walking' : 'standing', marks, step, body }
  }
  return {
    reset,
    advance,
    pose,
    move,
    select,
    nearest,
    get seat() {
      return seat
    },
    get moving() {
      return !!shift
    },
    get yielding() {
      return yielding
    },
    get target() {
      return shift?.to
    },
  }
}
