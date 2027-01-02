import type { Road } from './types'
export type Signal = { axis: number; line: number }
const lanes = new WeakMap<Road, Map<string, Signal>>()
const approach = (x: number, z: number, dx: number, dz: number) =>
  [x, z, dx, dz].map((t) => Math.round(t * 100)).join('/')
// Gate only approaches that actually have a signal pole. The reverse direction
// of the same polyline may end at a different intersection.
export function flag(road: Road, x: number, z: number, dx: number, dz: number, signal: Signal) {
  if (!lanes.has(road)) lanes.set(road, new Map())
  lanes.get(road)!.set(approach(x, z, dx, dz), signal)
}
export function signalFor(road: Road, x: number, z: number, dx: number, dz: number) {
  return lanes.get(road)?.get(approach(x, z, dx, dz))
}
export function signalColor(t: number, axis: number) {
  const step = (t + axis * 15) % 30
  return step < 11 ? 2 : step < 13 ? 1 : 0
}
export function approachLimit(gap: number, speed: number, phase: number, walk: boolean) {
  // Cars already beyond the braking point clear the box. Keep people who
  // have stepped onto the crossing moving until they reach the other side.
  if (phase === 2 || gap < -0.05 || (phase === 1 && !walk && speed * speed > 9 * gap)) return Infinity
  return Math.sqrt(Math.max(0, gap) * (walk ? 3.2 : 6))
}
