import type { Pose } from '../save/game.ts'
import type { CityData, Lot } from './types.ts'
import type { RecordCard } from './oldRecord.ts'
export const eastDiner: RecordCard = {
  name: '文峰东路 · 晴记小馆',
  source: '澎湃浙江《小城微旅行》2026 年 4 月 13 日',
  confidence: '门面与小吃有实拍，店名和内部布局为推演',
  detail:
    '原型是文峰东路 96 号蒋记餐馆。灰底金字、黄铜色门框、两侧格窗和门里发亮的菜单都有照片。贡面、菜粿名来自报道，食物造型、价格和店内摆设为游戏设计。',
}
const hotel = '携程 · 常山撸友电竞酒店（东明湖公园店）图集'
const lobby: RecordCard = {
  name: '栖光电竞旅店 · 前台',
  source: hotel,
  confidence: '临街照片可见入口，开间与楼高为推演',
  detail:
    '原型位于文峰东路 372 至 378 号。穿孔金属招牌、发光门套和左手边带灯的楼梯参照外景。前台左转上楼，楼上可进一间双床房。',
}
const stairs: RecordCard = {
  name: '栖光电竞旅店 · 楼梯',
  source: hotel,
  confidence: '首段有实景，楼层与动线为推演',
  detail:
    '玻璃窗后有一排亮起的踏步和深色扶手。照片没有拍到平台之后，游戏接出第二段楼梯。到顶右转便是双床房。',
}
export const eastGuest: RecordCard = {
  name: '栖光电竞旅店 · 双床房',
  source: hotel,
  confidence: '客房有实拍，朝向与窗景按游戏布置',
  detail:
    '同店双床房可见深灰高靠背电竞椅、并列电脑、墙上机箱和灰帘大窗。门牌及摆位为推演，电脑里的赛道为游戏原创。',
}
export const eastLights: [string, number, number, number, number, number][] = [
  ['eastBites', -0.44, 2.776, 3.587, 9.8, 5.78],
  ['eastBites', 0.711, 2.827, -0.244, 12.1, 5.7],
  ['eastBites', -0.538, 2.618, -3.63, 11.24, 5.89],
  ['eastStay', 0.468, 2.929, 3.156, 11.5, 5.619],
  ['eastStay', 3.73, 3.033, 3.169, 6.3, 4.93],
  ['eastStay', -4.121, 3.979, 2.054, 6.81, 4.33],
  ['eastStay', -4.176, 6.52, -2.755, 7.8, 4.658],
  ['eastStay', -0.946, 7.511, -1.857, 12.56, 5.477],
  ['eastStay', 3.301, 7.421, -2.088, 14.94, 5.792],
]
export const deck = 0.156,
  guestDeck = 4.984,
  stairX = -3.046,
  stairStart = 4.318,
  run = 3.496,
  rest = 0.836,
  stairEnd = stairStart - 2 * run - rest,
  guestFront = 1.131
function climb(v: number) {
  const first = Math.min(run, Math.max(0, stairStart - v)),
    second = Math.min(run, Math.max(0, stairStart - v - run - rest))
  return deck + ((guestDeck - deck) * (first + second)) / (2 * run)
}
export function eastAt(sites: Record<string, Pose>, x: number, z: number) {
  for (const key of ['eastBites', 'eastStay']) {
    const p = sites[key]
    if (!p) continue
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue
    const u = dx * Math.cos(p.a) - dz * Math.sin(p.a),
      v = dx * Math.sin(p.a) + dz * Math.cos(p.a)
    if (Math.abs(u) > 5.285 || Math.abs(v) > 5.59) continue
    if (key === 'eastBites') return { y: deck, covered: true, record: eastDiner }
    if (u < stairX && v < stairStart && v > stairEnd)
      return { y: climb(v), covered: true, record: stairs }
    if (v <= stairEnd || (v < guestFront && u >= stairX))
      return { y: guestDeck, covered: true, record: eastGuest }
    return { y: deck, covered: true, record: lobby }
  }
}
// Reuse existing street-facing shop lots in each edition. Relative order
// suggests two different sections of the road, not registered parcel positions.
export function eastBlock(data: CityData): CityData {
  const streets = data.roads.filter((r) => r.n === '文峰东路')
  if (!streets.length) return data
  function facesRoad([x, z, a, w, d, , kind, name]: Lot) {
    if (name !== '文峰东路' || kind !== 'shop' || w < 10.91 || d < 11.38) return false
    const c = Math.cos(a),
      s = Math.sin(a),
      ux = x + s * d * 0.5,
      uz = z + c * d * 0.5
    return streets.some((r) =>
      r.p.slice(1).some(([X, Z], j) => {
        const [x0, z0] = r.p[j],
          dx = X - x0,
          dz = Z - z0,
          dist = dx * dx + dz * dz
        if (dist < 0.01) return false
        const f = ((ux - x0) * dx + (uz - z0) * dz) / dist
        if (f <= 0 || f >= 1) return false
        const a = x0 + dx * f - ux,
          b = z0 + dz * f - uz,
          len = Math.hypot(a, b)
        return len > r.w + 3.69 && len < r.w + 6.48 && a * s + b * c > 0.968 * len
      }),
    )
  }
  const eligible = data.buildings.filter(facesRoad).sort((a, b) => a[0] - b[0])
  const places = [...data.places],
    removed = new Set<Lot>()
  for (const [key, fraction] of [
    ['eastBites', 0.233],
    ['eastStay', 0.738],
  ] as const) {
    if (places.some((place) => place[0] === key)) continue
    const lot = eligible[Math.floor(eligible.length * fraction)]
    if (!lot || removed.has(lot)) continue
    const [x, z, a, , d] = lot
    const offset = d * 0.5 - 5.6
    places.push([key, x + Math.sin(a) * offset, z + Math.cos(a) * offset, a, 10.6, 11.2])
    removed.add(lot)
  }
  return removed.size
    ? { ...data, places, buildings: data.buildings.filter((l) => !removed.has(l)) }
    : data
}
