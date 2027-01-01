import type { Pose } from '../save/game'

export const terraceRise = 5.12
export const stride = 0.54,
  riser = 0.16,
  landing = 1.72,
  stairFoot = 40.8
export const stairHead = stairFoot - 32 * stride - landing
const unit = (t: number) => Math.max(0, Math.min(1, t))
export function stepsUp(v: number) {
  return (
    riser *
    (Math.max(0, Math.min(16, (stairFoot - v) / stride)) +
      Math.max(0, Math.min(16, (stairFoot - v - landing) / stride - 16)))
  )
}

// The terrain mesh and the walking surface share the same height function.
// The summit stays level under the brick pagoda and the two garden buildings.
export function hillRise(u: number, v: number) {
  const dx = Math.max(0, Math.abs(u) - 31.5) / 18,
    dz = Math.max(0, -v - 25) / 21
  const north = unit(1 - Math.hypot(dx, dz))
  const ease = north * north * (3 - 2 * north)
  const ramp = unit((42 - v) / (42 - stairHead))
  const steps = stepsUp(v) / terraceRise
  const mix = unit((Math.abs(u) - 7) / 12)
  return terraceRise * ease * (steps * (1 - mix) + mix * ramp * ramp * (3 - 2 * ramp))
}

export function onHill(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 72 || Math.abs(z - p.z) > 72) return
  const dx = x - p.x,
    dz = z - p.z,
    c = Math.cos(p.a),
    s = Math.sin(p.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (Math.abs(u) > 50 || v < -47 || v > 48) return
  return { u, v, up: hillRise(u, v) }
}
