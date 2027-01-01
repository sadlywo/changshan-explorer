import type { Pose } from '../save/game'

export const treads = 4,
  tread = 0.272,
  rise = 0.073,
  stairBase = 0.13,
  stairTop = 10.524
export const sillTop = 0.575,
  sillZ = 10.44,
  courtyardFloor = 0.191

/** Walking profile along the east entrance, from the street to the rear court. */
export function heritageHeight(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 14 || Math.abs(z - p.z) > 14) return
  const u = Math.abs((x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a))
  const v = (x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a)
  if (u > 3.138 || v < -7.15 || v > stairTop + treads * tread) return
  if (v >= stairTop) {
    if (u > 1.116) return
    // A smooth gradient joins the risers, preventing camera shake.
    const stairs = stairBase + rise * (treads - (v - stairTop) / tread)
    const blend = Math.max(0, 1 - (v - stairTop) / tread)
    return stairs + blend * (sillTop - stairBase - rise * treads)
  }
  if (v >= sillZ - 0.765) {
    if (u > 1.116) return
    const t = Math.min(1, 1 + (v - sillZ) / 0.765)
    return courtyardFloor + (sillTop - courtyardFloor) * t * t * (3 - 2 * t)
  }
  return courtyardFloor
}
