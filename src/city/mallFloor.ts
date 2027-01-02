import type { Pose } from '../save/game.ts'
import type { RecordCard } from './oldRecord.ts'

// The upper arcade wraps the stairwell on its north and east sides.
// PlazaAccess handles the hotel below the arcade and the guest floor above it.
export const stairX = -16.28,
  stairZ = 0.72,
  stairHalf = 1.76,
  rise = 4.42,
  tread = 0.323,
  stepsPerFlight = 13,
  landing = 1.19,
  lobbyY = 0.16,
  galleryY = lobbyY + rise,
  galleryX = -10.36,
  galleryZ = stairZ - stepsPerFlight * 2 * tread - landing

// The stairs leading to the restaurant occupy their own slice of the
// second-floor gallery. Their guardrails seal both long edges of this slice.
export const foodX = 9.25,
  foodZ = -10.24,
  foodHalf = 1.004,
  foodTread = 0.31,
  foodRun = foodTread * stepsPerFlight,
  foodLanding = 1.253,
  upperX = foodX + foodRun * 2 + foodLanding,
  upperY = 9.18,
  foodDoor = -8.61
const report = '2021 年 9 月 · 搜狐号「老东北烤肉东方店」图文'
const corner: RecordCard = {
  name: '东方广场 · 一层服务台',
  source: '衢州东方集团商贸及酒店介绍',
  detail:
    '广场与酒店分属两个入口。这里的胡柚、茶礼和服务台是按常山物产布置的游戏展陈。正对商场大门的楼梯通二楼，沿江景画廊往右可上三楼。',
  confidence: '业态有据，铺位和路线推演',
}
const arcade: RecordCard = {
  name: '东方广场 · 二层回廊',
  source: report,
  detail:
    '三楼烤肉店有历史照片。书屋、茶室和箱包店为游戏设计，沿常山江畔长画走到右侧，跟随红色「3F」路牌上楼。',
  confidence: '二层店名、货架和回廊均为推演',
}
const foodCourt: RecordCard = {
  name: '东方广场 · 三楼餐饮区',
  source: report,
  detail:
    '2021 年文章明确老东北烤肉在常山东方广场三楼。照片可见商场的浅色地砖、深色格栅顶、白色边吊顶和门口一排等位椅。穿过红招牌下的入口可以看餐桌。',
  confidence: '所在楼层与店面有据，楼梯和通道为推演',
}
export const mallGrill: RecordCard = {
  name: '东方广场 · 炭香烤肉',
  source: report,
  detail:
    '参考三楼老东北烤肉店的历史照片，保留红底白字、竖木格、绿色圆灯、暗色卡座和木桌中嵌入的圆烤盘。照片可见切片肉、烤肠和配菜。店名、桌数和用餐体验为游戏设计。',
  confidence: '同店旧照可核对，当前经营状态未核实',
}
export const mallLights: [number, number, number, number, number][] = [
  [11.51, 8.69, foodZ, 10.82, 5.68],
  [15.74, 10.37, foodZ, 12.81, 5.78],
  [20.828, 12.587, -10.912, 13.726, 6.92],
  [19.937, 11.667, -7.533, 9.67, 5.833],
  ...[-3.493, 0.139, 3.799].map((v): [number, number, number, number, number] => [
    20.165,
    11.276,
    v,
    8.628,
    4.86,
  ]),
]
export function mallRecord(mall: Pose | undefined, x: number, z: number) {
  const y = mallHeight(mall, x, z)
  if (y === undefined || !mall) return
  if (y < galleryY) return corner
  if (y === galleryY) return arcade
  const v = (x - mall.x) * Math.sin(mall.a) + (z - mall.z) * Math.cos(mall.a)
  return y >= upperY && v > foodDoor ? mallGrill : foodCourt
}
export function mallHeight(mall: Pose | undefined, x: number, z: number) {
  if (!mall || Math.abs(x - mall.x) > 28 || Math.abs(z - mall.z) > 28) return
  const dx = x - mall.x,
    dz = z - mall.z,
    c = Math.cos(mall.a),
    s = Math.sin(mall.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (u < -23.2 || u > 23.2 || v < -14.4 || v > 7.5) return
  if (u >= upperX) return upperY
  if (u > foodX && Math.abs(v - foodZ) < foodHalf) {
    const t = u - foodX
    return (
      galleryY +
      ((Math.min(foodRun, t) + Math.max(0, t - foodRun - foodLanding)) * (upperY - galleryY)) /
        (2 * foodRun)
    )
  }
  if (u > galleryX || v <= galleryZ) return galleryY
  if (Math.abs(u - stairX) > stairHalf || v >= stairZ) return lobbyY
  const run = stepsPerFlight * tread,
    t = stairZ - v
  return lobbyY + ((Math.min(t, run) + Math.max(0, t - run - landing)) * rise) / (2 * run)
}
