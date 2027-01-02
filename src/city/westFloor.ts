import type { Pose } from '../save/game.ts'
import type { CityData } from './types.ts'
import type { RecordCard } from './oldRecord.ts'
import { overlaps, transform } from './diningFloor.ts'

const stalls: Record<'ximen' | 'kiln' | 'longmen', RecordCard> = {
  ximen: {
    name: '西门大街 · 弄堂夹饼摊',
    source: '人间旅行指南《常山》与凤凰网旅游《赏味这个浙西美味小县城》',
    confidence: '两组摊前实拍，门牌与弄堂深度未核实',
    detail:
      '橙棚横跨窄弄，蓝桶支着黑铁锅，摊边有丝网漏勺和一篮萝卜丝。报道分别写工行对面和旁边，游戏只保留与烤饼店同在大街的关系。',
  },
  kiln: {
    name: '西门大街 · 桶炉烤饼',
    source: '人间旅行指南 · 大街 66 号龙门烤饼，2019 年 1 月',
    confidence: '烤饼有照片，店面、炉位和室内为推演',
    detail:
      '取材于龙门烤饼。报道能看到饼面焦斑和一小撮黑芝麻。游戏将店放在夹饼弄西边，柜台旁陈列桶炉和刚烤好的饼。',
  },
  longmen: {
    name: '龙门口 · 知味馆',
    source: '人间旅行指南 2019 年探店、鲜辣常山 2024 年胜利街篇',
    confidence: '门楼与吃食有多角度实拍，店铺相对位置与内进为推演',
    detail:
      '原型为胜利街与龙门口附近的品香馆。两组照片都拍到蓝色柱子、红窗格和白底墨字。抬头可见瓦檐下的灯笼，进门后有手写菜单、排好的馄饨和煎肉饼的铁盘。',
  },
}
export function westBlock(data: CityData): CityData {
  const road = data.roads.find((r) => r.n === '大街')
  if (!road || data.places.some(([k]) => k === 'ximen' || k === 'longmen')) return data
  // Use an existing segment in each edition. Offsets compose the walk, not an address lookup.
  const publicMap = data.edition === 'illustration',
    cross = road.p.at(publicMap ? -4 : -2),
    end = road.p.at(publicMap ? -5 : -1)
  if (!cross || !end) return data
  const [x, z] = cross,
    a = Math.atan2(end[1] - z, x - end[0])
  const p = transform({ x, z, a }, -46, -(road.w + 3.16 + 5.35)),
    q = transform(p, -8, 0),
    s = transform(p, 19, 0)
  const places = [...data.places],
    back = transform(q, 0, -10.337)
  places.push(['ximen', q.x, q.z, a, 38, 10.7], ['longmen', s.x, s.z, a, 16, 10.7])
  return {
    ...data,
    places,
    buildings: data.buildings.filter((l) => !overlaps(p, l, 54, 10.7) && !overlaps(back, l, 12.8, 4.1)),
  }
}
export function westAt(
  sites: Record<string, Pose>,
  x: number,
  z: number,
): { y: number; covered: boolean; record: RecordCard; key: keyof typeof stalls } | undefined {
  for (const id of ['ximen', 'longmen']) {
    const p = sites[id]
    if (!p) continue
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx) > 13 || Math.abs(dz) > 13) continue
    const u = dx * Math.cos(p.a) - dz * Math.sin(p.a),
      v = dx * Math.sin(p.a) + dz * Math.cos(p.a)
    if (Math.abs(v) > 5.35) continue
    const key =
      id === 'longmen'
        ? Math.abs(u) < 2.69
          ? 'longmen'
          : undefined
        : Math.abs(u) < 1.8
          ? 'ximen'
          : Math.abs(u + 5.55) < 3.69
            ? 'kiln'
            : undefined
    if (key) return { y: 0.174, covered: key !== 'ximen' || v >= 2.03, record: stalls[key], key }
  }
}
