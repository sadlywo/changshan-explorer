import type { Network } from './network'
import type { Pose } from '../save/game'
import * as mall from './mallFloor'
import * as east from './eastFloor'
import * as baima from './baimaFloor'
import * as library from './libraryFloor'
import { departmentLayout } from './departmentFloor'

// The navigation surface stays continuous. These intervals describe the
// horizontal tops of the visible treads, including their projecting edges.
type Cell = { start: number; end: number; height: number }
export type Stairway = {
  name: string
  x: number
  z: number
  dx: number
  dz: number
  half: number
  tread: number
  length: number
  run: number
  landing: number
  lip: number
  cells: Cell[]
}
type Sources = Pick<Network, 'sites' | 'shopRooms'>
const cache = new WeakMap<Sources, Stairway[]>()
export function stairways(net: Sources) {
  const previous = cache.get(net)
  if (previous) return previous
  const list: Stairway[] = []
  function add(
    name: string,
    p: Pose | undefined,
    u: number,
    v: number,
    angle: number,
    half: number,
    base: number,
    top: number,
    run: number,
    n: number,
    landing: number,
    lip: number,
    cap = 0,
    entry = base,
  ) {
    if (!p) return
    const c = Math.cos(p.a),
      s = Math.sin(p.a),
      x = p.x + u * c + v * s,
      z = p.z - u * s + v * c
    const yaw = p.a + angle,
      dx = -Math.sin(yaw),
      dz = -Math.cos(yaw)
    const tread = run / n,
      flights = landing ? 2 : 1,
      length = run * flights + landing
    const cells: Cell[] = []
    // Virtual cells extend past the first and last riser so both feet can
    // transition to regular walking on a level surface.
    const flat = (start: number, length: number, steps: number, height: number) => {
      for (let i = 0; i < steps; i++)
        cells.push({
          start: start + (i * length) / steps,
          end: start + ((i + 1) * length) / steps,
          height,
        })
    }
    flat(-5 * tread, 5 * tread, 5, entry)
    for (let j = 0; j < flights; j++) {
      const origin = j * (run + landing)
      if (j) flat(run, landing, Math.round(landing / tread), (base + top) / 2)
      for (let i = 0; i < n; i++) {
        cells.push({
          start: origin + i * tread,
          end: origin + (i + 1) * tread,
          height: base + ((top - base) * (j * n + i + 1)) / (n * flights) + cap,
        })
      }
    }
    flat(length, 5 * tread, 5, top)
    list.push({ name, x, z, dx, dz, half, tread, length, run, landing, lip, cells })
  }
  const sites = net.sites
  add(
    'mall',
    sites.mall,
    mall.stairX,
    mall.stairZ,
    0,
    mall.stairHalf,
    mall.lobbyY,
    mall.galleryY,
    mall.tread * mall.stepsPerFlight,
    mall.stepsPerFlight,
    mall.landing,
    0.016,
  )
  add(
    'dining',
    sites.mall,
    mall.foodX,
    mall.foodZ,
    -Math.PI / 2,
    mall.foodHalf,
    mall.galleryY,
    mall.upperY,
    mall.foodRun,
    mall.stepsPerFlight,
    mall.foodLanding,
    0.014,
  )
  add(
    'eastStay',
    sites.eastStay,
    -4.124,
    east.stairStart,
    0,
    1.02,
    east.deck,
    east.guestDeck,
    east.run,
    13,
    east.rest,
    0.028,
  )
  add(
    'aifei',
    sites.aifei,
    1.8,
    -3.27,
    Math.PI / 2,
    1.59,
    baima.base,
    baima.top,
    baima.flight,
    baima.steps,
    0,
    0.018,
    0.004,
  )
  const q = Math.SQRT1_2,
    center = (library.stairDivider + library.wingLength) / 2
  add(
    'library',
    sites.library,
    (center + library.stairStart) * q,
    library.wingAxis + (center - library.stairStart) * q,
    -Math.PI / 4,
    (library.wingLength - library.stairDivider) / 2,
    library.libraryDeck,
    library.upperDeck,
    library.stairRun,
    12,
    library.stairRest,
    0.012,
  )
  for (const [[x, z, a, w, d, h], id] of net.shopRooms) {
    if (id !== 8) continue
    const plan = departmentLayout(w, d, h)
    if (plan)
      add(
        'department',
        { x, z, a },
        (plan.side + plan.divider + 0.212) / 2,
        plan.start,
        0,
        (plan.divider - plan.side - 0.24) / 2,
        0.14,
        plan.top,
        plan.start - plan.wall,
        plan.steps,
        0,
        0.019,
        0.002,
        0.12,
      )
  }
  cache.set(net, list)
  return list
}

export const along = (f: Stairway, x: number, z: number) => (x - f.x) * f.dx + (z - f.z) * f.dz
export const across = (f: Stairway, x: number, z: number) => (z - f.z) * f.dx - (x - f.x) * f.dz
export function stairInfluence(f: Stairway, d: number) {
  const q = Math.max(0, Math.min(1, (Math.min(d, f.length - d) + 0.86) / 0.56))
  return q * q * (3 - 2 * q)
}

// Preserve the component parallel to each tread. drive.tick normally
// normalizes diagonals, so normalize before reducing the climbing component.
export function stairInput(f: Stairway, p: Pose, forward: number, right: number, running: boolean) {
  const rate = stairInfluence(f, along(f, p.x, p.z))
  const ax = -f.dx * Math.sin(p.a) - f.dz * Math.cos(p.a)
  const az = f.dx * Math.cos(p.a) - f.dz * Math.sin(p.a)
  const length = Math.max(1, Math.hypot(forward, right))
  const limit = (f.tread * (running ? 3.55 : 2.45)) / (running ? 3.85 : 1.58)
  const excess = (forward * ax + right * az) * rate * (1 - limit)
  return [(forward - excess * ax) / length, (right - excess * az) / length] as const
}
export function stairAt(net: Sources | undefined, x: number, z: number) {
  if (!net) return
  for (const f of stairways(net)) {
    const distance = along(f, x, z)
    if (distance < -0.87 || distance > f.length + 0.87) continue
    if (Math.abs(across(f, x, z)) < f.half) return f
  }
}
