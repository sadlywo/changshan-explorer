import type { Pose } from '../save/game.ts'
import type { CityData } from './types.ts'
import type { RecordCard } from './oldRecord.ts'
import { transform, overlaps } from './diningFloor.ts'

// Dimensions of the walkable reconstruction. Only one article places the pancake
// shop east of the crossing. The other two addresses do not establish a side.
export const shengliRow = [
  { key: 'steam', at: 23.15, width: 18, shop: 6.78, recess: 0.51 },
  { key: 'riverPot', at: 46.15, width: 27.86, shop: 10.58, recess: 0.88 },
  { key: 'laneSnack', at: 80, width: 25.6, shop: 7.58, recess: 0 },
] as const
type Key = (typeof shengliRow)[number]['key']
const article = '清明游常山 · 2025 年 4 月胜利街篇'
const cards: Record<Key, RecordCard> = {
  steam: {
    name: '胜利街 · 早禾醅糕铺',
    source: article + '、鲜辣常山 2024 年小吃篇',
    detail:
      '原型是胜利街 69 号徐大妈醅糕店。照片可核对米浆糕、铺在表面的肉末、葱花、辣椒和切开的扇形。店里能看到整笼和切片，另有山茶油煎过的吃法。',
    confidence: '门牌与菜品有据，门窗、炉灶、楼层和街道朝向为推演',
  },
  riverPot: {
    name: '胜利街 · 江鲜鱼馆',
    source: article,
    detail:
      '原型是胜利街 63 号杨家餐馆。橙红汤锅、豆腐、鱼片、粉皮和蔬菜参考报道。窗边摆着小桌，里侧是备菜台。两家店的门牌都有记录，间距与中间铺面尚未核对。',
    confidence: '门牌与水煮鱼有据，整栋楼和餐桌布置为推演',
  },
  laneSnack: {
    name: '胜利街 · 东口夹饼店',
    source: article,
    detail:
      '取材于陆阿姨臭豆腐夹饼。报道将它放在胜利街与龙门路交叉口以东约 80 米，配图可看见条状臭豆腐、烧饼和碎辣椒。与早年工行附近露天摊是否同源待核，游戏把两种场景分别呈现。',
    confidence: '相对方向和夹馅有照片或文字，店铺所在一侧与门面为推演',
  },
}
export function shengliBlock(data: CityData): CityData {
  const road = data.roads.find((r) => r.n === '大街')
  if (!road || data.places.some(([k]) => shengliRow.some((t) => t.key === k))) return data
  const publicMap = data.edition === 'illustration',
    p = road.p.at(publicMap ? -4 : -2),
    q = road.p.at(-3)
  if (!p || !q) return data
  const base = { x: p[0], z: p[1], a: Math.atan2(p[1] - q[1], q[0] - p[0]) }
  const places = [...data.places],
    strip = shengliRow.map(({ key, width, at, recess }) => {
      const south = key === 'laneSnack'
      const o = transform(
        base,
        at,
        (south ? 1 : -1) * (road.w + 3.19 + 5.35 + recess),
        south ? Math.PI : 0,
      )
      places.push([key, o.x, o.z, o.a, width, 10.7])
      return { o, width }
    })
  return {
    ...data,
    places,
    buildings: data.buildings.filter((l) => !strip.some(({ o, width }) => overlaps(o, l, width, 10.7))),
  }
}
export function shengliAt(sites: Record<string, Pose>, x: number, z: number) {
  const start = sites.riverPot
  if (!start || Math.abs(x - start.x) > 44 || Math.abs(z - start.z) > 44) return
  for (const { key, shop } of shengliRow) {
    const p = sites[key]
    if (!p) continue
    const dx = x - p.x,
      dz = z - p.z,
      c = Math.cos(p.a),
      s = Math.sin(p.a)
    if (Math.abs(dx * c - dz * s) < shop * 0.5 && Math.abs(dx * s + dz * c) < 5.35)
      return { record: cards[key], key }
  }
}
