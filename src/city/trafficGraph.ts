import { signalFor, type Signal } from './intersection.ts'
import type { Road } from './types'
export type Kind = 'walk' | 'bike' | 'car'
export type Edge = {
  x: number
  z: number
  dx: number
  dz: number
  len: number
  road: Road
  next: Edge[]
  signal?: Signal
  back: Edge
  reverse?: boolean
  divided?: boolean
  underDeck?: boolean
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const cell = 72
const hash = (x: number, z: number) => Math.floor(x / cell) * 65536 + Math.floor(z / cell)
// Paired decks use the forward geometry of each carriageway.
const bridgeDeck = (e: Edge) =>
  e.road.b && ['常山大桥', '金川大桥', '徐村大桥', '富足山大桥'].includes(e.road.n)
export const paired = (e: Edge) => e.divided || bridgeDeck(e)
export const usable = (e: Edge, kind: Kind) =>
  !e.underDeck &&
  (kind === 'walk'
    ? e.road.k !== 'motorway' && e.road.k !== 'trunk'
    : !(e.reverse && paired(e)) &&
      e.road.s > 0 &&
      e.road.w >= (kind === 'car' ? 2.6 : 1.92) &&
      !['footway', 'pedestrian', 'steps', 'path', 'cycleway'].includes(e.road.k))

// Keep paths directed to make hand-offs across ways cheap. The two sides of
// a bridge meet the ground only at shared path nodes, never at a 2D crossing.
const graphs = new WeakMap<Road[], ReturnType<typeof makeGraph>>()
export function graphFor(roads: Road[]) {
  let g = graphs.get(roads)
  if (!g) {
    g = makeGraph(roads)
    graphs.set(roads, g)
  }
  return g
}
function makeGraph(roads: Road[]) {
  const junctions = new Map<string, Edge[]>(),
    grid = new Map<number, Edge[]>()
  function at(x: number, z: number) {
    const key = Math.round(x * 5) + ',' + Math.round(z * 5)
    let list = junctions.get(key)
    if (!list) junctions.set(key, (list = []))
    return list
  }
  const edges: Edge[] = []
  for (const road of roads) {
    for (let j = 1; j < road.p.length; j++) {
      const [x, z] = road.p[j - 1],
        [X, Z] = road.p[j],
        len = Math.hypot(X - x, Z - z)
      if (!(len > 0.23)) continue
      const dx = (X - x) / len,
        dz = (Z - z) / len
      const f = { x, z, dx, dz, len, road, next: at(X, Z) } as Edge
      const r: Edge = {
        x: X,
        z: Z,
        dx: -dx,
        dz: -dz,
        len,
        road,
        next: at(x, z),
        back: f,
        reverse: true,
      }
      f.back = r
      f.signal = signalFor(road, X, Z, dx, dz)
      r.signal = signalFor(road, x, z, -dx, -dz)
      edges.push(f)
      f.next.push(r)
      r.next.push(f)
      const count = Math.ceil(len / (cell * 0.5))
      let previous = NaN
      for (let k = 0; k <= count; k++) {
        const key = hash(x + ((X - x) * k) / count, z + ((Z - z) * k) / count)
        if (previous === key) continue
        let list = grid.get(key)
        if (!list) grid.set(key, (list = []))
        list.push(f)
        previous = key
      }
    }
  }
  // The playable surface is still flat. Route background traffic around the
  // lower segment of a grade separation, never laterally across a bridge deck.
  const decks = edges.filter(bridgeDeck)
  const approaches = new Set<Road>()
  for (const d of decks) {
    for (const e of [...d.next, ...d.back.next]) {
      if (e.road.n === '大桥北路' || e.road.n === '大桥路') approaches.add(e.road)
    }
  }
  for (const e of edges) {
    if (approaches.has(e.road)) e.divided = e.back.divided = true
    if (e.road.b) continue
    for (const d of decks) {
      const det = e.dx * d.dz - e.dz * d.dx
      if (Math.abs(det) < 0.01) continue
      const dx = d.x - e.x,
        dz = d.z - e.z
      const along = (dx * d.dz - dz * d.dx) / det
      const over = (dx * e.dz - dz * e.dx) / det
      if (along >= -0.01 && along <= e.len + 0.01 && over > 0.25 && over < d.len - 0.25) {
        e.underDeck = e.back.underDeck = true
        break
      }
    }
  }
  function closest(p: { x: number; z: number }) {
    const result: { edge: Edge; dist: number; along: number }[] = []
    const seen = new Set<Edge>()
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const row = grid.get(hash(p.x + cell * i, p.z + cell * j))
        if (!row) continue
        for (const edge of row) {
          if (seen.has(edge)) continue
          seen.add(edge)
          const dx = p.x - edge.x,
            dz = p.z - edge.z,
            along = clamp(dx * edge.dx + dz * edge.dz, 0, edge.len)
          const dist = Math.hypot(dx - edge.dx * along, dz - edge.dz * along)
          if (dist < 110) result.push({ edge, dist, along })
        }
      }
    return result.sort((a, b) => a.dist - b.dist)
  }
  return { closest, edges }
}
