import type { Pose } from '../save/game'

export const yard = 0.198,
  sill = 0.362,
  front = 16

// Game heights. The original threshold has no surveyed dimension.
export function dechuanHeight(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 24 || Math.abs(z - p.z) > 24) return
  const dx = x - p.x,
    dz = z - p.z,
    c = Math.cos(p.a),
    s = Math.sin(p.a)
  const u = Math.abs(dx * c - dz * s),
    v = dx * s + dz * c
  if (u > 13.4 || v > 17.97 || v < -16.8) return
  if (v < front - 0.6) return yard
  if (v < front + 0.15 && u > 1.2) return
  if (u > 1.2 || v > front + 0.9) return 0.128
  // Interpolate over shallow worn steps on both sides of the lintel.
  if (v < front) return yard + (sill - yard) * Math.min(1, (v - front + 0.6) / 0.46)
  return 0.128 + (sill - 0.128) * Math.min(1, (front + 0.9 - v) / 0.75)
}
