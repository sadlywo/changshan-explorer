import { MathUtils, type Group } from 'three'
import type { V } from './geometry'

const { clamp, smoothstep, lerp } = MathUtils
const angle = (v: number) => Math.atan2(Math.sin(v), Math.cos(v))
const foot = (side: number) => ({
  side,
  x: side * 0.092,
  z: side * 0.038,
  a: 0,
  pitch: 0,
  lift: 0,
  fromX: 0,
  fromZ: 0,
  fromA: 0,
  fromPitch: 0,
  fromLift: 0,
  progress: 1,
  duration: 1,
  landing: 0,
  finish: false,
  ankle: [side * 0.092, 0.08, side * 0.038] as V,
  yaw: 0,
})
type Foot = ReturnType<typeof foot>

// Longitudinal lower hull of the rubber from footwear(). Adjacent
// vertices exchange support at a known inclination. Integrating their
// heights gives the axle's longitudinal travel about the shifting pivot.
const profile = [
  [0.06882, 0.0795],
  [-0.09312, 0.0795],
  [-0.1261, 0.0791],
  [-0.13871, 0.07766],
  [-0.15326, 0.07465],
  [-0.16005, 0.07275],
  [-0.16587, 0.07087],
  [-0.16975, 0.0695],
]
const soleHull = profile.map(([z, h], i) => {
  const prev = profile[i - 1]
  const a = i ? Math.atan((h - prev[1]) / (prev[0] - z)) : 0
  return { z, h, a, c: Math.cos(a), s: Math.sin(a) }
})
function sole(f: Foot) {
  const a = f.pitch,
    c = Math.cos(a),
    s = Math.sin(a)
  let z = 0,
    k = 0
  while (k + 1 < soleHull.length && a < soleHull[k + 1].a) {
    const from = soleHull[k++],
      to = soleHull[k]
    z += from.h * (to.s - from.s) + from.z * (from.c - to.c)
  }
  const pivot = soleHull[k]
  z += pivot.h * (s - pivot.s) + pivot.z * (pivot.c - c)
  f.ankle[0] += z * Math.sin(f.yaw)
  f.ankle[1] = 0.0005 + pivot.h * c + pivot.z * s + f.lift
  f.ankle[2] += z * Math.cos(f.yaw)
}

function swing(f: Foot, duration: number, finish = false) {
  f.fromX = f.x
  f.fromZ = f.z
  f.fromA = f.a
  f.fromPitch = f.pitch
  f.fromLift = f.lift
  f.progress = 0
  f.duration = duration
  f.finish = finish
}

/** Support is anchored in the walking surface's frame. Capture the actual
 * displacement, including wall sliding and backward or lateral input.
 * A stationary preview can still walk on a virtual treadmill using speed. */
export function gait(root: Group, seed: number, elder: boolean) {
  const feet = [foot(-1), foot(1)]
  const body = { feet, walk: 0, run: 0, swing: 0, weight: 0, lean: 0, y: 0.878, turn: 0, roll: 0 }
  let time = 0,
    px = 0,
    pz = 0,
    pa = 0,
    x = 0,
    z = 0,
    a = 0,
    active = false,
    lead = 0,
    countdown = 0,
    stance = 0.4,
    omega = 0,
    launch = false
  const reset = () => {
    for (const f of feet) Object.assign(f, foot(f.side))
    x = z = a = omega = countdown = 0
    active = false
    body.walk = body.run = body.lean = body.weight = body.turn = body.roll = body.swing = 0
    body.y = 0.878
  }
  function tick(dt: number, vx: number, vz: number, rotation: number) {
    const speed = Math.hypot(vx, vz)
    const c = Math.cos(a),
      s = Math.sin(a)
    const side = vx * c - vz * s,
      forward = -vx * s - vz * c
    const turning = Math.abs(rotation)
    const moving = speed > 0.026 || turning > 0.23
    const run = smoothstep(speed, 1.94, 3.76)
    const lateral = Math.abs(side) / Math.max(0.01, speed)
    const drive = clamp(forward / 1.16, -1, 1)
    const effort = clamp((speed + turning * 0.24) / 0.82, 0, 1)
    const period = lerp(clamp(0.63 - 0.142 * speed - (elder ? 0.042 : 0), 0.37, 0.58), 0.309, run)
    const step = Math.min(
      period,
      lerp(0.348, 0.615, run) / Math.max(0.01, Math.abs(side)),
      turning > 0.4 ? 0.376 : 1,
    )
    const flight = step * (0.84 + 0.54 * run + 0.08 * lateral)
    const support = step * 2 - flight
    const fade = 1 - Math.exp(-dt * 10)
    body.walk = lerp(body.walk, effort, fade)
    body.run = lerp(body.run, run, fade)
    omega = lerp(omega, rotation, 1 - Math.exp(-dt * 22))
    body.turn = lerp(body.turn, clamp(omega, -2, 2), fade)
    body.lean = lerp(body.lean, clamp(forward / 1.58, -0.54, 1) + 1.48 * run * drive, fade)
    const restDistance = (f: Foot) => {
      const dx = f.x - x,
        dz = f.z - z
      return Math.hypot(
        dx * c - dz * s - 0.092 * f.side,
        dx * s + dz * c - 0.038 * f.side,
        0.1 * angle(a - f.a),
      )
    }
    if (moving && !active) {
      lead = lateral > 0.48 ? +(side > 0) : +(forward < 0)
      if (!speed) lead = +(rotation < 0)
      if (feet[1 - lead].progress < 1) lead = 1 - lead
      const start = Math.min(step * 0.64, 0.346 / Math.max(0.1, speed))
      swing(feet[lead], start)
      launch = true
      countdown = start + Math.max(0, step - flight)
      lead = 1 - lead
      stance = countdown
      for (const f of feet) f.landing = 0
    } else if (moving) {
      countdown -= dt
      // Shorten the remaining support time when accelerating into a run.
      countdown = Math.min(countdown, step)
      if (countdown < 0) {
        const reduce = launch ? Math.max(0, flight - step) : 0
        swing(feet[lead], flight - reduce)
        launch = false
        lead = 1 - lead
        countdown += step - reduce
      }
      stance = support
    } else {
      if (active) {
        for (const f of feet) {
          if (f.progress < 1) swing(f, clamp(0.113 + restDistance(f) * 0.26, 0.12, 0.26), true)
        }
      }
      if (feet.every((f) => f.progress >= 1)) {
        const d0 = restDistance(feet[0]),
          d1 = restDistance(feet[1])
        const d = Math.max(d0, d1)
        if (d > 0.004) swing(feet[+(d1 > d0)], 0.138 + Math.min(0.132, 0.28 * d), true)
      }
    }
    active = moving
    x += dt * vx
    z += dt * vz
    a += dt * rotation
    const ca = Math.cos(a),
      sa = Math.sin(a)
    let balance = 0,
      pressure = 0
    for (const f of feet) {
      if (f.progress < 1) {
        const locked = f.progress >= 0.941
        const raw = f.progress + dt / f.duration
        const p = (f.progress = Math.min(1, raw))
        const finish = f.finish || !moving
        // Predict the centre of the next support, following the arc of a turn.
        const delay = finish ? 0 : (1 - raw) * f.duration + support * (0.47 - 0.12 * run)
        const arc = clamp(omega * delay, -1.1, 1.1)
        const yaw = a + arc
        const dx = (vx * Math.cos(0.5 * arc) + vz * Math.sin(0.5 * arc)) * delay
        const dz = (vz * Math.cos(0.5 * arc) - vx * Math.sin(0.5 * arc)) * delay
        const width = finish ? 0.092 : 0.076 + 0.172 * lateral
        const offset = finish ? 0.038 * f.side : 0
        const tx = x + dx + Math.cos(yaw) * width * f.side + Math.sin(yaw) * offset
        const tz = z + dz - Math.sin(yaw) * width * f.side + Math.cos(yaw) * offset
        // Commit the landing a fraction before touchdown. Small changes in
        // the predicted turn must not pull the heel sideways as it lands.
        const u = smoothstep(p, 0.023, 0.941)
        if (!locked) {
          f.x = lerp(f.fromX, tx, u)
          f.z = lerp(f.fromZ, tz, u)
          f.a = f.fromA + angle(yaw - f.fromA) * u
        }
        const rise = Math.sin(Math.PI * p) ** 1.36
        const amplitude = finish
          ? Math.min(0.05, 0.14 * Math.hypot(f.fromX - tx, f.fromZ - tz))
          : (0.042 + 0.039 * effort + 0.109 * run) *
            (elder ? 0.8 : 1) *
            clamp(f.duration / 0.267, 0.54, 1)
        f.lift =
          f.fromLift * (1 - u) + amplitude * rise * (1 + (finish ? 0 : 0.38) * Math.cos(p * Math.PI))
        const land = finish ? 0 : drive * (0.193 - 0.097 * run)
        f.pitch =
          lerp(f.fromPitch, land, smoothstep(p, 0.29, 0.92)) -
          (finish ? 0 : drive * (0.17 + 0.47 * run) * rise * (1 - p))
        if (p >= 1) {
          f.landing = (raw - 1) * f.duration
          f.fromPitch = land
        }
      } else {
        f.landing += dt
        const left = lead === +(f.side > 0) ? countdown : countdown + step
        if (moving) {
          const touch = f.fromPitch * (1 - smoothstep(f.landing, 0, stance * 0.226))
          const toe = drive * (0.405 + 0.29 * run) * (1 - smoothstep(left, 0, stance * 0.235))
          f.pitch = touch - toe
        } else f.pitch *= Math.exp(-dt * 24)
        const weight = Math.sin(Math.PI * clamp(f.landing / stance, 0, 1))
        balance += weight * f.side
        pressure += weight
      }
      f.yaw = angle(f.a - a)
      const dx = f.x - x,
        dz = f.z - z
      f.ankle[0] = dx * ca - dz * sa
      f.ankle[2] = dx * sa + dz * ca
      sole(f)
    }
    const arms = (feet[1].ankle[2] - feet[0].ankle[2]) / (0.59 + 0.28 * run)
    body.swing = lerp(body.swing, clamp(arms, -1, 1), 1 - Math.exp(-dt * 24))
    body.weight = lerp(body.weight, balance, 1 - Math.exp(-dt * 24))
    body.roll = lerp(body.roll, clamp(omega * forward * 0.021, -0.095, 0.095), fade)
    const walk = 0.846 + 0.033 * Math.min(1, pressure)
    const sprint = 0.903 - 0.128 * Math.min(1, pressure)
    body.y = lerp(body.y, lerp(0.878, lerp(walk, sprint, body.run), body.walk), 1 - Math.exp(-dt * 39))
    // Keep the knee just short of extension during heel strike.
    const sway = 0.026 * body.weight
    for (const f of feet) {
      const [x0, y, z0] = f.ankle
      body.y = Math.min(
        body.y,
        y + Math.sqrt(Math.max(0.335, 0.817 ** 2 - (x0 - 0.087 * f.side - sway) ** 2 - z0 * z0)),
      )
    }
  }
  return (t: number, speed: number) => {
    const dt = t - time,
      scale = root.scale.x
    let dx = (root.position.x - px) / scale,
      dz = (root.position.z - pz) / scale
    const rotation = angle(root.rotation.y - pa)
    if (
      dt < 0 ||
      dt > 0.2 ||
      Math.hypot(dx, dz) > Math.max(0.19, dt * 5.7) ||
      Math.abs(rotation) > 0.95
    ) {
      reset()
    } else if (dt > 0) {
      if (Math.abs(dx) + Math.abs(dz) < 1e-7 && Math.abs(speed) > 0.01) {
        dx = (-Math.sin(root.rotation.y) * speed * dt) / scale
        dz = (-Math.cos(root.rotation.y) * speed * dt) / scale
      }
      const basis = a - pa
      const vx = (dx * Math.cos(basis) + dz * Math.sin(basis)) / dt
      const vz = (dz * Math.cos(basis) - dx * Math.sin(basis)) / dt
      const n = Math.ceil(dt * 100)
      for (let k = 0; k < n; k++) tick(dt / n, vx, vz, clamp(rotation / dt, -6, 6))
    }
    time = t
    px = root.position.x
    pz = root.position.z
    pa = root.rotation.y
    return body
  }
}
