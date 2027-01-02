import type { Pose } from '../save/game'
import { postLobbyAt } from './postalFloor.ts'
import { mallHeight } from './mallFloor.ts'
export { mallHeight }

function stationAt(station: Pose | undefined, x: number, z: number) {
  if (!station || Math.abs(x - station.x) > 49 || Math.abs(z - station.z) > 49) return
  const dx = x - station.x,
    dz = z - station.z,
    c = Math.cos(station.a),
    s = Math.sin(station.a)
  const u = Math.abs(dx * c - dz * s),
    v = dx * s + dz * c
  if (v < (u < 26.16 ? -10.6 : -0.8) || v > 13.86 || u > (v < 6.2 ? 44.6 : 43.94)) return
  return { u, v }
}

export function stationHeight(station: Pose | undefined, x: number, z: number) {
  const offset = stationAt(station, x, z)
  if (!offset) return
  if (offset.v < 6.2) return 1.615
  if (offset.v < 9.8) return 1.609
  // Interpolate the nine risers to avoid camera shake on the way up.
  return 0.133 + Math.min(9, (13.86 - offset.v) / 0.449) * 0.163
}

export function inHall(sites: Record<string, Pose>, x: number, z: number) {
  const p = stationAt(sites.station, x, z)
  return p
    ? p.v < (p.u < 5.45 ? 10.18 : 6.3)
    : postLobbyAt(sites.post, x, z) || mallHeight(sites.mall, x, z) !== undefined
}
