import type { Pose, Restaurant } from '../save/game.ts'
import type { CityData, Feature, Lot } from './types.ts'
import type { RecordCard } from './oldRecord.ts'

export type Shop =
  | Exclude<
      Restaurant,
      'grill' | 'steam' | 'riverPot' | 'laneSnack' | 'eastBites' | 'kiln' | 'longmen' | 'ximen'
    >
  | 'duoyuan'
type Unit = { key: Shop; site: string; u: number; v: number; a: number }
export const units: Unit[] = [
  { key: 'dazhong', site: 'dazhong', u: 0, v: 0, a: 0 },
  { key: 'donglu', site: 'donglu', u: 0, v: 0, a: 0 },
  { key: 'yaoji', site: 'youxiang', u: 11, v: 12.4, a: -Math.PI / 2 },
  { key: 'tiantian', site: 'youxiang', u: 11, v: 1.48, a: -Math.PI / 2 },
  { key: 'duoyuan', site: 'youxiang', u: -11, v: 12.4, a: Math.PI / 2 },
  { key: 'chungeng', site: 'youxiang', u: 0, v: -14.14, a: 0 },
]
const shoot = '《寻味常其林》常山好味小馆 · 2026 年 3 月'
const walk = '《清明游常山》柚香城步行街篇 · 2025 年 4 月'
function entry(
  name: string,
  detail: string,
  source = shoot,
  confidence = '有同店实拍，室内尺度和铺位为推估',
): RecordCard {
  return { name, source, confidence, detail }
}
export const diningRecords: Record<Shop, RecordCard> = {
  dazhong: entry(
    '白马路 · 阿禾餐馆',
    '取材于大众餐馆。报道中的白马路 140 号有三扇通高玻璃，白底红字和门边一对红联。从座位向里走，点菜台后就是后厨。架上的调料和餐桌位置按游戏布置。',
  ),
  donglu: entry(
    '定阳南路 · 东篱饭店',
    '取材于东鲁饭店。照片中左侧是开着的备菜间，右边有绿条棚、玻璃门和一排靠墙餐位。室内两块手写菜单与蔬菜筐均有照片可对照。',
  ),
  chungeng: entry(
    '柚香商贸城 · 柚里人家',
    '取材于春耕犁园。照片里，蓝色山形灯箱下挂着暖色灯笼。看过门边的格扇，走进店里找整面黑板的手写菜名和明档样菜。照片墙上的小画是为游戏绘制的。',
  ),
  yaoji: entry(
    '柚香城 · 阿溪黑鱼面',
    '取材于姚记黑鱼面。报道将面店放在步行街交叉口、多元饰品超市旁。宽面、鱼片、青葱和红椒按碗中实拍制作。相对朝向没有得到确认。',
    walk,
    '菜品有实拍，门面与店内布局为推演',
  ),
  tiantian: entry(
    '柚香城 · 桥头小炒',
    '取材于天天餐馆。报道写到这家小馆紧邻姚记黑鱼面，照片能看到青红椒和炒脆肠。厨房、门头和餐桌为游戏设计。',
    walk,
    '有邻店与菜品线索，建筑为推演',
  ),
  duoyuan: entry(
    '柚香城 · 小枝饰品铺',
    '取材于多元饰品超市。报道用这间店标识面馆的位置。暂未查到能同时辨读两家招牌的照片，游戏以相对的两间店表示邻近关系。',
    walk,
    '有店名与邻近关系，货架和位置为推演',
  ),
}
export function transform(p: Pose, u: number, v: number, a = 0): Pose {
  const c = Math.cos(p.a),
    s = Math.sin(p.a)
  return { x: p.x + c * u + s * v, z: p.z - s * u + c * v, a: p.a + a }
}
export function diningUnits(sites: Record<string, Pose>) {
  return units.flatMap(({ site, u, v, a, key }) =>
    sites[site] ? [{ ...transform(sites[site], u, v, a), key, record: diningRecords[key] }] : [],
  )
}
export function diningAt(places: ReturnType<typeof diningUnits>, x: number, z: number) {
  for (const q of places) {
    const dx = x - q.x,
      dz = z - q.z
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue
    const u = dx * Math.cos(q.a) - dz * Math.sin(q.a),
      v = dx * Math.sin(q.a) + dz * Math.cos(q.a)
    if (Math.abs(u) < 5.28 && Math.abs(v) < 5.31) return q
  }
}
export function overlaps(p: Pose, [x, z, a, w, d]: Lot, width = 41.4, depth = 40.4) {
  const dx = x - p.x,
    dz = z - p.z
  if (Math.hypot(dx, dz) > Math.hypot(width, depth) / 2 + 0.25 + Math.hypot(w, d) / 2) return false
  for (const angle of [a, p.a]) {
    for (const v of [angle, angle + Math.PI / 2]) {
      const bound = (yaw: number, width: number, depth: number) =>
        0.5 * (width * Math.abs(Math.cos(yaw - v)) + depth * Math.abs(Math.sin(yaw - v)))
      if (
        Math.abs(dx * Math.cos(v) - dz * Math.sin(v)) >
        bound(p.a, width, depth) + bound(a, w, d) + 0.15
      )
        return false
    }
  }
  return true
}
// No new survey data. Reuse the front edge of each existing street lot.
// The alley composition changes with the road graph of the selected edition.
export function diningBlock(data: CityData) {
  const places = [...data.places],
    removed = new Set<Lot>()
  const has = (key: string) => places.some((p) => p[0] === key)
  const add = (feature: Feature) => places.push(feature)
  for (const [road, key] of [
    ['定阳南路', 'donglu'],
    ['白马路', 'dazhong'],
  ]) {
    if (has(key)) continue
    const options = data.buildings.filter(
      (l) =>
        l[7] === road && l[3] > 11.2 && l[4] > 11 && (key !== 'dazhong' || (l[0] > 200 && l[2] < 1)),
    )
    const street = data.roads.filter((r) => r.n === road)
    const lot = options
      .sort(([x, z], [u, v]) => Math.hypot(x, z) - Math.hypot(u, v))
      .find(([x, z, a, , d]) => {
        const door = transform({ x, z, a }, 0, d / 2)
        return street.some((r) =>
          r.p.slice(1).some(([u, v], j) => {
            const [i, k] = r.p[j],
              dx = u - i,
              dz = v - k,
              len = Math.hypot(dx, dz)
            if (len < 0.01) return false
            const t = ((door.x - i) * dx + (door.z - k) * dz) / (len * len)
            if (t <= 0 || t >= 1) return false
            const ox = i + t * dx - door.x,
              oz = k + t * dz - door.z,
              dist = Math.hypot(ox, oz)
            return (
              dist >= r.w + 2.55 &&
              dist < r.w + 6.5 &&
              ox * Math.sin(a) + oz * Math.cos(a) > dist * 0.96
            )
          }),
        )
      })
    if (!lot) continue
    const [x, z, a, , d] = lot,
      p = transform({ x, z, a }, 0, d / 2 - 5.3)
    removed.add(lot)
    add([key, p.x, p.z, a, 10.6, 10.6])
  }
  const start = data.roads.find((r) => r.n === '白马路')?.p[0]
  if (start && !has('youxiang')) {
    let spot: Pose | undefined
    if (data.edition === 'illustration') spot = { x: start[0] + 34.7, z: start[1] - 31.74, a: 0 }
    else {
      const link = data.roads.find(
        (r) => !r.n && r.p.length === 2 && r.p[1][0] === start[0] && r.p[1][1] === start[1],
      )?.p[0]
      const leg =
        link &&
        data.roads.find(
          (r) => !r.n && r.k === 'residential' && r.p[0][0] === link[0] && r.p[0][1] === link[1],
        )?.p[1]
      if (link && leg) {
        const a = Math.atan2(leg[1] - link[1], link[0] - leg[0])
        spot = transform({ x: link[0], z: link[1], a }, -39, -30.2)
      }
    }
    if (spot) {
      const lots = data.buildings.filter((l) => overlaps(spot, l))
      for (const l of lots) removed.add(l)
      add(['youxiang', spot.x, spot.z, spot.a, 41.4, 40.4])
    }
  }
  return { ...data, places, buildings: data.buildings.filter((l) => !removed.has(l)) }
}
