import type { Pose } from '../save/game.ts'
import type { RecordCard } from './oldRecord.ts'

// Three different occupied levels share the same x,z projection here.
// The arcade uses the original collision world. Hotel floors are reached
// through the street portal or from inside the lift, never from the gallery.
export type HotelFloor = 0 | 1 | 18
export const suiteY = 14 + 12 * 2.66 + 0.025
export const lobbyY = 0.234
type Footprint = [number, number, number, number]
const lift: Footprint[] = [
  [4.96, -3.36, 0.15, 2.62],
  [7.04, -3.36, 0.15, 2.62],
  [6, -4.55, 2.2, 0.16],
  [5.14, -2.07, 0.6, 0.19],
  [6.86, -2.07, 0.6, 0.19],
]
const lobby: Footprint[] = [
  ...lift,
  [0, 0.08, 9.3, 0.2],
  [-1.72, -1.24, 12.6, 2.68],
  [0, 1.18, 8.6, 2.42],
  [0, 5.66, 1.72, 1.72],
  [4.55, -0.81, 0.22, 2.3],
  [7.48, -2.02, 1.08, 0.23],
  [4.55, -2.02, 0.86, 0.23],
  [-7.53, 3.93, 0.91, 8.93],
  [-6.08, 1.95, 1.17, 2.29],
  [-6.06, 4.7, 1.13, 1.3],
  [7.67, 1.76, 0.67, 13.08],
  [-8.05, 4.63, 0.23, 8.3],
  ...[-1, 1].flatMap((d): Footprint[] => [
    [d * 4.79, 5.49, 0.69, 0.69],
    [d * 6.95, 8.25, 2.47, 0.27],
    [d * 5.72, 9.84, 0.21, 3.43],
    [d * 3.47, 11.36, 4.56, 0.25],
    [d * 3.78, 11.37, 0.62, 0.85],
  ]),
]
const upstairs: Footprint[] = [
  ...lift,
  [4.38, -1.64, 0.2, 6.23],
  [4.67, -2.1, 0.62, 0.25],
  [7.04, 0.06, 5.33, 0.18],
  [12.94, -2.2, 11.84, 0.22],
  [18.77, -0.91, 0.19, 2.77],
  [14.85, 0.06, 7.85, 0.18],
  [9.75, 0.682, 0.12, 1.249],
  [9.46, 2.44, 0.19, 4.74],
  [15.18, 4.79, 11.63, 0.18],
  [20.61, 2.28, 0.16, 5.11],
  [10.99, 1.6, 3.25, 0.14],
  [12.51, 4.1, 0.15, 1.42],
  [12.51, 1.86, 0.15, 0.65],
  [9.92, 3.23, 0.75, 3.1],
  [11.89, 4.32, 0.61, 0.68],
  [16.27, 3.57, 2.15, 2.36],
  [16.27, 2.12, 1.43, 0.48],
  [14.8, 4.42, 0.64, 0.65],
  [17.74, 4.42, 0.64, 0.65],
  [15.93, 0.38, 3.26, 0.55],
  [14.88, 0.762, 0.61, 0.562],
  [13.45, 4.39, 1.68, 0.79],
  [19.63, 3.95, 1.21, 1.33],
  [19.56, 2.79, 0.67, 0.63],
]
const source = '衢州东方集团酒店介绍、2018 年开业图文及携程同店图集'
const confidence = '同店照片可核对局部，层位与动线为游戏设计'
export const reception: RecordCard = {
  name: '东方广场酒店 · 大堂',
  source,
  confidence,
  detail:
    '沿山水画往右，经过木饰柱，走进右侧的金色客梯，可到高层客房。大堂缩短了进深和挑高，楼上是商场回廊。',
}
export const liftCard: RecordCard = {
  name: '东方广场酒店 · 客梯',
  source,
  confidence,
  detail: '走进电梯再按 E 选择楼层。客房层开放一间样板房，可在窗边看城景，原路乘梯下楼。',
}
export const corridor: RecordCard = {
  name: '东方广场酒店 · 18 层走廊',
  source,
  confidence,
  detail: '出电梯向左沿地毯走到 1806，推开的门内是客房。电梯在走廊尽头，循金色指示返回一楼。',
}
export const skyRoom: RecordCard = {
  name: '东方广场酒店 · 1806',
  source,
  confidence,
  detail:
    '房间参考同店大床房的山景床头、窗边椅、写字台与干湿分区。楼层和房号虚构。窗外是实时渲染的游戏街区。',
}
export class PlazaAccess {
  level: HotelFloor = 0
  private getSite: () => Pose | undefined
  constructor(site: () => Pose | undefined) {
    this.getSite = site
  }
  point(x: number, z: number) {
    const p = this.getSite()
    if (!p || Math.abs(x - p.x) > 27 || Math.abs(z - p.z) > 27) return
    const c = Math.cos(p.a),
      s = Math.sin(p.a)
    return { u: (x - p.x) * c - (z - p.z) * s, v: (x - p.x) * s + (z - p.z) * c }
  }
  region(u: number, v: number) {
    if (this.level === 18) return u > 4.15 && u < 20.85 && v > -4.85 && v < 5
    if (this.level === 1) return u > -8.3 && u < 8.05 && v > -4.85 && v < 11.74
    return Math.abs(u) < 1.37 && v > 10.66 && v < 11.74
  }
  height(x: number, z: number) {
    const q = this.point(x, z)
    return q && this.region(q.u, q.v) ? (this.level === 18 ? suiteY : lobbyY) : undefined
  }
  blocked(u: number, v: number, r: number) {
    return (this.level === 18 ? upstairs : lobby).some(([a, b, w, d]) => {
      const x = Math.max(0, Math.abs(u - a) - w / 2),
        z = Math.max(0, Math.abs(v - b) - d / 2)
      return x * x + z * z < r * r
    })
  }
  clear(x: number, z: number) {
    const q = this.point(x, z)
    if (!q || !this.region(q.u, q.v)) return
    if (this.level === 0 && Math.abs(q.u) > 1.1) return false
    return !this.blocked(q.u, q.v, 0.309)
  }
  sync(p: Pose) {
    const q = this.point(p.x, p.z)
    if (!q || !this.region(q.u, q.v)) {
      this.level = 0
      return
    }
    if (!this.level && Math.abs(q.u) < 1.1 && q.v < 11.54) this.level = 1
  }
  restore(p: Pose, n: number) {
    this.level = n === 1 || n === 18 ? n : 0
    if (this.level && !this.clear(p.x, p.z)) this.level = 0
  }
  card(x: number, z: number) {
    if (!this.level) return
    const q = this.point(x, z)
    if (!q || !this.region(q.u, q.v)) return
    if (q.u > 4.88 && q.u < 7.14 && q.v < -2.25) return liftCard
    if (this.level === 18) return q.v > 0.04 ? skyRoom : corridor
    return reception
  }
  camera(x: number, z: number, dx: number, dz: number, max: number) {
    const p = this.point(x, z)
    if (!this.level || !p || !this.region(p.u, p.v)) return
    const a = this.getSite()!.a,
      c = Math.cos(a),
      s = Math.sin(a)
    for (let d = 0.1; d <= max + 0.1; d += 0.095)
      if (this.blocked(p.u + d * (c * dx - s * dz), p.v + d * (s * dx + c * dz), 0.13))
        return Math.max(0.21, d - 0.23)
    return max
  }
}
