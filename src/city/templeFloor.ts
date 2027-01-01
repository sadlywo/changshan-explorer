import type { Pose } from '../save/game'
export const rise = 0.17,
  run = 0.48,
  treadCount = 10,
  frontStep = 17.7,
  platform = 0.12 + treadCount * rise
export function templeAt(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 51 || Math.abs(z - p.z) > 51) return
  const dx = x - p.x,
    dz = z - p.z,
    c = Math.cos(p.a),
    s = Math.sin(p.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (Math.abs(u) > 16.5 || v < -29 || v > 37) return
  return 0.12 + rise * Math.max(0, Math.min(treadCount, (frontStep - v) / run))
}
