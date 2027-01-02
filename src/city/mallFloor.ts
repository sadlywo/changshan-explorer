import type { Pose } from '../save/game'

// The upper arcade wraps the stairwell on its north and east sides.
// No public route passes under it: ground-height queries stay single valued.
export const stairX = -16.28,
  stairZ = 0.72,
  stairHalf = 1.76,
  rise = 4.42,
  tread = 0.323,
  stepsPerFlight = 13,
  landing = 1.19,
  lobbyY = 0.16,
  galleryY = lobbyY + rise,
  galleryX = -10.36,
  galleryZ = stairZ - stepsPerFlight * 2 * tread - landing

export function mallHeight(mall: Pose | undefined, x: number, z: number) {
  if (!mall || Math.abs(x - mall.x) > 28 || Math.abs(z - mall.z) > 28) return
  const dx = x - mall.x,
    dz = z - mall.z,
    c = Math.cos(mall.a),
    s = Math.sin(mall.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (u < -23.2 || u > 23.2 || v < -14.4 || v > 7.5) return
  if (u > galleryX || v <= galleryZ) return galleryY
  if (Math.abs(u - stairX) > stairHalf || v >= stairZ) return lobbyY
  const run = stepsPerFlight * tread,
    t = stairZ - v
  return lobbyY + ((Math.min(t, run) + Math.max(0, t - run - landing)) * rise) / (2 * run)
}
