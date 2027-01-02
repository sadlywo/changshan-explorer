import { BufferAttribute, BufferGeometry, Mesh, MathUtils, type Group } from 'three'
import { along, across, stairInfluence, type Stairway } from '../city/stairFloor'
import type { gait } from './gait'
import type { V } from './geometry'

type Motion = ReturnType<ReturnType<typeof gait>>
const { smoothstep, lerp, clamp } = MathUtils
const parity = (n: number) => (n % 2 ? 1 : -1)

// The flat ground disc would cut through the risers. Use a pair of
// clipped footprints sharing its material and the same single draw slot.
function footprints(group: Group, flat: Mesh) {
  const g = new BufferGeometry()
  const n = 20
  const positions = new BufferAttribute(new Float32Array((n + 1) * 6), 3)
  const colors = new BufferAttribute(new Float32Array((n + 1) * 8), 4)
  const index: number[] = []
  const ring = Array.from({ length: n }, (_, j) => [
    Math.cos((j * 2 * Math.PI) / n),
    Math.sin((j * 2 * Math.PI) / n),
  ])
  for (const a of [0, n + 1])
    for (let j = 0; j < n; j++) index.push(a, a + ((j + 1) % n) + 1, a + j + 1)
  g.setAttribute('position', positions)
  g.setAttribute('color', colors)
  g.setIndex(index)
  const marks = new Mesh(g, flat.material)
  marks.name = '楼梯鞋底投影'
  marks.frustumCulled = false
  group.add(marks)
  return {
    marks,
    place(
      k: number,
      along: number,
      across: number,
      h: number,
      alpha: number,
      low: number,
      high: number,
      right: number,
      back: number,
    ) {
      const center = k * (n + 1)
      positions.setXYZ(center, along * right - across * back, h, along * back + across * right)
      colors.setXYZW(center, 0.014, 0.01, 0.016, alpha * 0.74)
      for (let j = 0; j < n; j++) {
        const d = clamp(along + 0.176 * ring[j][0], low, high)
        const r = across + 0.116 * ring[j][1]
        positions.setXYZ(center + j + 1, d * right - r * back, h, d * back + r * right)
      }
      if (k) {
        positions.needsUpdate = true
        colors.needsUpdate = true
      }
    },
  }
}

/** The navigation ramp is the reference for the root and camera. Animate
 * ankles and pelvis relative to that ramp using the actual stepped surface.
 * At the boundaries of each interval both shoes are supported. Reversing
 * travel retraces the swing, and a stop eases to the closest such boundary. */
export function stairWalk(root: Group, flat: Mesh) {
  let previous: Stairway | undefined,
    last = 0,
    distance = 0,
    phase = 0
  let prevAcross = 0,
    sideStep = 0
  let marks: ReturnType<typeof footprints> | undefined
  const shoes = [-1, 1].map(() => ({ ankle: [0, 0, 0] as V, pitch: 0, yaw: 0 }))
  const out = {
    feet: shoes,
    walk: 0,
    run: 0,
    swing: 0,
    weight: 0,
    lean: 0,
    y: 0,
    turn: 0,
    roll: 0,
    dip: 0,
  }
  return (motion: Motion, f: Stairway | undefined, time: number) => {
    flat.visible = true
    if (marks) marks.marks.visible = false
    if (!f) {
      previous = undefined
      return motion
    }
    const d = along(f, root.position.x, root.position.z)
    const amount = stairInfluence(f, d)
    if (!amount) {
      previous = undefined
      return motion
    }
    const dt = time - last,
      dd = d - distance
    const r = across(f, root.position.x, root.position.z)
    const cells = f.cells
    const i = cells.findIndex((s) => s.end > d)
    if (i <= 0 || i >= cells.length - 1) return motion
    const actual = i + (d - cells[i].start) / (cells[i].end - cells[i].start)
    if (f !== previous || dt < 0 || dt > 0.2 || Math.abs(dd) > 0.49) {
      phase = Math.round(actual)
      sideStep = 0
    } else if (dt > 0) {
      const moving = Math.abs(dd) > dt * 0.018
      const target = moving ? actual : Math.round(phase)
      const rate = moving ? 4.53 : 2.59
      phase += clamp(target - phase, -dt * rate, dt * rate)
      phase = clamp(phase, actual - 0.54, actual + 0.54)
      const lateralSpeed = Math.abs(r - prevAcross) / dt
      const crossing =
        smoothstep(lateralSpeed, 0.04, 0.45) * (1 - smoothstep(Math.abs(dd) / dt, 0.03, 0.41))
      sideStep = lerp(sideStep, crossing, 1 - Math.exp(-dt * 24))
    }
    prevAcross = r
    previous = f
    last = time
    distance = d
    const j = clamp(Math.floor(phase), 1, cells.length - 2)
    const u = clamp(phase - j, 0, 1)
    const scale = root.scale.x
    const level = (y: number) => (y - root.position.y) / scale
    // Local right and backward axes projected onto the direction uphill.
    const c = Math.cos(root.rotation.y),
      s = Math.sin(root.rotation.y)
    const right = f.dx * c - f.dz * s,
      back = f.dx * s + f.dz * c
    const facing = -back
    // Keep the tip below the next projecting nosing, allowing some heel
    // overhang on the narrower treads in the library.
    const extent = 0.056 * Math.abs(right) + Math.max(0.18 * facing, -0.077 * facing)
    const seat = (k: number) => {
      const cell = cells[k]
      const centre = (cell.start + cell.end) * 0.5 - 0.05 * scale * facing
      return Math.min(centre, cell.end - extent * scale - f.lip - 0.009)
    }
    const low = cells[j - 1].height,
      mid = cells[j].height,
      high = cells[j + 1].height
    const arc = Math.sin(Math.PI * u)
    const transfer = smoothstep(u, 0.227, 0.819)
    const raised =
      low + (mid - low) * smoothstep(u, 0, 0.237) + (high - mid) * smoothstep(u, 0.23, 0.532)
    const side = parity(j)
    const weight = side * arc
    out.weight = lerp(motion.weight, weight, amount)
    out.walk = motion.walk
    out.run = motion.run
    out.lean = lerp(motion.lean, motion.lean + 0.71 * facing, amount)
    out.dip = amount * (0.098 - 0.071 * facing) * (0.68 + 0.32 * motion.walk)
    out.roll = motion.roll
    out.turn = motion.turn
    const hip = level(lerp(low, mid, u)) + 0.829 + 0.013 * arc
    out.y = lerp(motion.y, hip, amount)
    marks ??= footprints(root, flat)
    flat.visible = false
    marks.marks.visible = true
    for (const k of [0, 1]) {
      const src = motion.feet[k],
        foot = shoes[k]
      const planted = src.side === side
      const anchor = planted ? seat(j) : lerp(seat(j - 1), seat(j + 1), transfer)
      const horizontal = (anchor - d) / scale
      // Strafe along the tread using the regular foot-lock trajectory.
      const lateral = lerp(
        facing * src.side * 0.092 + right * clamp(src.ankle[2], -0.18, 0.18),
        facing * src.ankle[0] + right * src.ankle[2],
        sideStep,
      )
      const clearance = planted ? 0 : arc
      const y = level(planted ? mid : raised) + 0.081 + clearance * 0.078 + src.lift * sideStep
      foot.ankle[0] = lerp(src.ankle[0], horizontal * right - lateral * back, amount)
      foot.ankle[1] = lerp(src.ankle[1], y, amount)
      foot.ankle[2] = lerp(src.ankle[2], horizontal * back + lateral * right, amount)
      foot.pitch = lerp(src.pitch, 0.132 * clearance * facing * Math.cos(Math.PI * u), amount)
      foot.yaw = src.yaw * (1 - amount)
      const dx = foot.ankle[0] - 0.087 * src.side - 0.026 * out.weight
      const limit = foot.ankle[1] + Math.sqrt(Math.max(0.34, 0.811 ** 2 - dx * dx - foot.ankle[2] ** 2))
      out.y = Math.min(out.y, limit)
      const cell = cells[planted ? j : u < 0.36 ? j - 1 : u > 0.64 ? j + 1 : j]
      const lo = (cell.start - d - f.lip + 0.003) / scale,
        hi = (cell.end - d - f.lip - 0.003) / scale
      const darkness = 1 - smoothstep(y - level(cell.height), 0.083, 0.235)
      marks.place(
        k,
        clamp(horizontal + 0.05 * facing, lo, hi),
        lateral,
        level(cell.height) + 0.008,
        darkness,
        lo,
        hi,
        right,
        back,
      )
    }
    // Opposite arm and knee lead. The hands holding a bag, handlebars
    // or umbrella remain controlled by the role's original target.
    out.swing = lerp(
      motion.swing,
      motion.walk * clamp((shoes[1].ankle[2] - shoes[0].ankle[2]) / 0.535, -0.78, 0.78),
      amount,
    )
    return out
  }
}
