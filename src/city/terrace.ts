import type { Pose } from '../save/game'

// One set of dimensions drives the stair mesh and the walking surface.
// Use the line through the nosings for feet and eye height to avoid camera judder.
export const deck = 4.32,
  edge = 22,
  foot = 34,
  halfFlight = 3.4,
  steps = 28
export function greenSlope(u: number, v: number) {
  const r = Math.max(Math.abs(u), Math.abs(v))
  const t = Math.max(0, Math.min(1, (36 - r) / 14))
  const apron = v > 20 ? Math.max(0, Math.min(1, (Math.abs(u) - 3.6) / 5)) : 1
  return (
    0.12 + apron * t * t * (3 - 2 * t) * (2.62 + 0.27 * Math.sin(u * 0.56) + 0.2 * Math.cos(v * 0.68))
  )
}
export function terraceHeight(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 40 || Math.abs(z - p.z) > 40) return
  const u = (x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a)
  const v = (x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a)
  if (Math.abs(u) <= edge && Math.abs(v) <= edge) return deck
  if (Math.abs(u) <= halfFlight && v > edge && v <= foot)
    return 0.12 + ((deck - 0.12) * (foot - v)) / (foot - edge)
  if (Math.max(Math.abs(u), Math.abs(v)) < 36) return greenSlope(u, v)
}
