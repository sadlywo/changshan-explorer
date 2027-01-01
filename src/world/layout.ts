import { net } from '../city/network.ts'
export const crossings = [-110, 0, 110],
  rows = [-76, 0, 76]
export const shops = { bun: { x: -49, z: -10.25 }, pie: { x: 27, z: -10.25 } }
export const timeSeat = { x: -57, z: 15 }
export const park = { x: -55, z: 32 }
export function roadDistance(x: number, z: number) {
  return Math.min(...crossings.map((i) => Math.abs(x - i)), ...rows.map((i) => Math.abs(z - i)))
}
export function groundHeight(x: number, z: number) {
  if (net) return net.y(x, z)
  if (z < -120.8) return 0.15
  const d = roadDistance(x, z)
  return Math.max(0, Math.min(0.12, (d - 5) * 0.6))
}
export const bounds = { x: 137, south: 96, north: -126 }
export const inBounds = (x: number, z: number) =>
  net ? net.inside(x, z) : Math.abs(x) < bounds.x && z < bounds.south && z > bounds.north
