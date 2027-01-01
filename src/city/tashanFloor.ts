import type { Pose } from '../save/game'

/** Local height above the surrounding crest. The last 9 cm of the paving ease the transition. */
export function huoranHeight(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 3.4 || Math.abs(z - p.z) > 3.4) return 0
  const c = Math.cos(p.a),
    s = Math.sin(p.a)
  const u = Math.abs((x - p.x) * c - (z - p.z) * s),
    v = Math.abs((x - p.x) * s + (z - p.z) * c)
  const edge = Math.max(v, (Math.sqrt(3) / 2) * u + v * 0.5)
  return Math.min(1, Math.max(0, (2.567 - edge) / 0.09)) * 0.146
}
