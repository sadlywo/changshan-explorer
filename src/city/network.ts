import type { CityData, Point, Road, Stop } from './types'
import type { Pose } from '../save/game'

export function local(x: number, z: number, a: number, u: number, v: number) {
  return { x: x + u * Math.cos(a) + v * Math.sin(a), z: z - u * Math.sin(a) + v * Math.cos(a), a }
}
type Segment = { x: number; z: number; dx: number; dz: number; l: number; r: Road; a: number }
type Hit = { seg: Segment; d: number; x: number; z: number }
const cell = (x: number, z: number) => Math.floor(x / 50) * 10000 + Math.floor(z / 50)
export function project(s: Segment, x: number, z: number): Hit {
  const t = Math.min(s.l, Math.max(0, (x - s.x) * s.dx + (z - s.z) * s.dz))
  const px = s.x + t * s.dx,
    pz = s.z + t * s.dz
  return { seg: s, x: px, z: pz, d: Math.hypot(x - px, z - pz) }
}
export class Network {
  all: Segment[] = []
  grid = new Map<number, Segment[]>()
  water = new Map<number, Point[][]>()
  stops: Stop[] = []
  sites: Record<string, Pose> = {}
  spawn!: { person: Pose; bike: Pose; car: Pose }
  data: CityData
  constructor(data: CityData) {
    this.data = data
    for (const r of data.roads)
      for (let i = 1; i < r.p.length; i++) {
        const [x, z] = r.p[i - 1],
          [X, Z] = r.p[i],
          l = Math.hypot(x - X, z - Z)
        if (l < 0.01) continue
        const dx = (X - x) / l,
          dz = (Z - z) / l
        const s = { x, z, dx, dz, l, r, a: -Math.atan2(dz, dx) }
        this.all.push(s)
        for (
          let m = Math.floor((Math.min(x, X) - 53) / 50);
          m <= Math.floor((Math.max(x, X) + 53) / 50);
          m++
        )
          for (
            let n = Math.floor((Math.min(z, Z) - 53) / 50);
            n <= Math.floor((Math.max(z, Z) + 53) / 50);
            n++
          ) {
            const key = m * 10000 + n
            if (!this.grid.has(key)) this.grid.set(key, [])
            this.grid.get(key)!.push(s)
          }
      }
    for (const ring of data.banks)
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i],
          q = ring[(i + 1) % ring.length]
        for (
          let j = Math.floor(Math.min(p[1], q[1]) / 25);
          j <= Math.floor(Math.max(p[1], q[1]) / 25);
          j++
        ) {
          if (!this.water.has(j)) this.water.set(j, [])
          this.water.get(j)!.push([p, q])
        }
      }
    for (const [id, x, z, a] of data.places) this.sites[id] = { x, z, a }
    const a = this.sites.bun.a
    this.spawn = {
      person: local(0, 0, a, -75.4, -7.75),
      bike: { ...local(0, 0, a, -65.9, -4.1), a: a - Math.PI / 2 },
      car: { ...local(0, 0, a, -49.6, 3.36), a: a - Math.PI / 2 },
    }
    this.spawn.person.a = a - 0.98
    const add = (name: string, note: string, p: Pose) => this.stops.push({ name, note, ...p })
    const anchor = (id: string) => {
      const [x, z, a] = data.anchors[id]
      return { x, z, a }
    }
    const mark = (id: string, name: string, note: string, v: number) => {
      const { x, z, a } = this.sites[id]
      add(name, note, local(x, z, a, 0, v))
    }
    add('白马路', '清早吃一笼热包子', this.spawn.person)
    mark('park', '白马公园', '树荫、长椅与小广场', 15.2)
    mark('pie', '巷口夹饼', '点一份现炸的夹饼', 2.65)
    mark('pavilion', '滨江路', '步道、江风与亭阁', 7.5)
    mark('beimen', '北门老街', '穿过门楼，沿巷子慢走', 28)
    mark('pagoda', '塔山公园', '探访文峰塔下的公园', 34)
    mark('wenfeng', '文峰广场', '天马与广场花坛', 29)
    mark('museum', '南滨江路', '江畔公共文化建筑', 32)
    add('常山大桥', '沿双塔斜拉桥向北过江', anchor('bridge'))
    mark('gym', '紫港体育馆', '城东文教片区', 49)
    mark('mall', '东方广场', '外港大道沿线的商圈', 28)
    mark('station', '常山站', '站前广场，绕到侧面看列车', 42)
    add('金川大桥', '从江北回到老城', anchor('gold'))
    add('赵家坪', '天马路西段与居住街坊', anchor('west'))
    add('城南', '定阳南路与车站街区', anchor('south'))
    add('富足山大桥', '从东南面横穿江面', anchor('east'))
    add('新都大道', '城西工业片区', anchor('factory'))
  }
  at(x: number, z: number) {
    return this.grid.get(cell(x, z)) || []
  }
  nearest(x: number, z: number, car = false, wide = false) {
    let best: Hit | undefined
    let bestScore = Infinity
    for (const s of wide ? this.all : this.at(x, z)) {
      if (car && !s.r.s) continue
      const p = project(s, x, z)
      const score = p.d - (car ? s.r.w : 0) + (wide && car && s.r.w < 3.6 ? 15 : 0)
      if (score < bestScore) {
        best = p
        bestScore = score
      }
    }
    return best
  }
  drive(x: number, z: number) {
    for (const s of this.at(x, z)) if (s.r.s && project(s, x, z).d < s.r.w - 0.76) return true
    return false
  }
  wet(x: number, z: number) {
    let inside = false
    for (const [[u, v], [U, V]] of this.water.get(Math.floor(z / 25)) || []) {
      if (v > z != V > z && x < ((U - u) * (z - v)) / (V - v) + u) inside = !inside
    }
    return inside
  }
  inside(x: number, z: number) {
    const [l, t, r, b] = this.data.bounds
    if (x <= l + 2 || x >= r - 2 || z <= t + 2 || z >= b - 2) return false
    const wet = this.wet(x, z)
    let near = false
    for (const s of this.at(x, z)) {
      const h = project(s, x, z)
      if (h.d < s.r.w + s.r.s - 0.25) return true
      if (h.d < 94) near = true
    }
    return near && !wet
  }
  y(x: number, z: number) {
    let d = 2
    for (const s of this.at(x, z)) if (s.r.s) d = Math.min(d, project(s, x, z).d - s.r.w)
    return 0.035 + Math.min(1, Math.max(0, (d + 0.06) / 0.23)) * 0.085
  }
  title(x: number, z: number) {
    const loc = this.stops.find(
      (q, i) => i > 0 && Math.hypot(q.x - x, q.z - z) < (i === 2 ? 5 : i === 1 ? 8 : 21),
    )
    if (loc) return loc.name
    const n = this.nearest(x, z)
    if (n?.seg.r.n) return n.seg.r.n
    if (this.data.edition === 'illustration') {
      if (z < -550) return x > 2000 ? '站前片区' : '紫港街道'
      if (x < -1550) return '金川街道'
      if (z > 1020) return '城南'
      if (x > -945 && x < -260 && z > -192 && z < 130) return '北门街巷'
      return '天马街道'
    }
    if (z < -570) return x < -1700 ? '金川街道' : x > 2100 ? '站前片区' : '紫港街道'
    if (x < -1700) return '金川街道'
    if (z > 1030) return '城南'
    if (x < -680 && x > -1140 && z < 40) return '北门街巷'
    return '天马街道'
  }
}
export let net: Network | undefined
export function prepareNetwork() {
  const input = document.getElementById('urban-data')
  if (!input) return
  if (new URLSearchParams(location.search).has('classic')) {
    input.remove()
    return
  }
  const data = JSON.parse(input.textContent!) as CityData
  input.remove()
  net = new Network(data)
  return net
}
