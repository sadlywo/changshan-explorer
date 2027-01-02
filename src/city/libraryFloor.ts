import type { Pose } from '../save/game.ts'
import type { RecordCard } from './oldRecord.ts'

export const libraryDeck = 0.178
export const wingLength = 23.6,
  wingDepth = 9.64,
  wingAxis = -7
const entrance: RecordCard = {
  name: '人民路老图书馆',
  source: '维基共享资源《常山图书馆》',
  detail:
    '老照片中两翼在内角相接，屋顶能辨认图书馆和档案字样。进门向右可经玻璃楼梯间上二楼，门洞与楼梯为推演。',
  confidence: '楼体参照旧照，室内为游戏设计',
}
export const reading: RecordCard = {
  name: '老图书馆 · 外借区',
  source: '衢州发布 2017 年、衢州新闻网 2018 年',
  detail:
    '老馆一楼设外借区与展厅，二楼为阅览室。亮灯书墙、斜折层板和桌上白盆绿植参考一楼南孔书屋照片，具体摆放为推演。',
  confidence: '窗列及书架有照片，平面推演',
}

export const upperReading: RecordCard = {
  name: '老图书馆 · 二楼阅览室',
  source: '衢州发布 2017 年科普基地介绍、常山五一活动预告',
  detail:
    '资料记载二楼设阅览室，活动预告还提到二楼少儿阅览室。窗列参考老照片。阅览室所在翼、楼梯走向和阅览席均按游戏通行需要推演。',
  confidence: '楼层功能有记录，平面推演',
}
const stairCard: RecordCard = {
  name: '老图书馆 · 楼梯间',
  source: '2015 年江上清风1961拍摄的常山图书馆外景',
  detail:
    '右端可见纵向玻璃带和外凸玻璃体。照片不能确认楼梯位置和构造，游戏沿右翼前廊设置双段楼梯通往阅览室。',
  confidence: '外观有照片，楼梯为游戏设计',
}
export const rightEntry = 6.136,
  rightRail = 2.108,
  stairDivider = 21.28
export const upperDeck = 4.5,
  stairStart = 1.184,
  stairRun = 2.788,
  stairRest = 1.03,
  stairEnd = stairStart + 2 * stairRun + stairRest
function stairHeight(t: number) {
  const lower = Math.min(stairRun, Math.max(0, t - stairStart))
  const upper = Math.min(stairRun, Math.max(0, t - stairStart - stairRun - stairRest))
  return libraryDeck + (upperDeck - libraryDeck) * ((lower + upper) / (stairRun * 2))
}
export function libraryAt(
  p: Pose | undefined,
  x: number,
  z: number,
): { y: number; covered: boolean; record: RecordCard } | undefined {
  if (!p) return
  const dx = x - p.x,
    dz = z - p.z
  if (Math.abs(dx) > 31 || Math.abs(dz) > 31) return
  const c = Math.cos(p.a),
    s = Math.sin(p.a)
  const a = dx * c - dz * s,
    b = dx * s + dz * c
  const u = (-a + b - wingAxis) * Math.SQRT1_2,
    t = (-a - b + wingAxis) * Math.SQRT1_2
  // Quarter-turn relative to the left wing. The central front aisle is
  // double-height so the walking surface is unique at every footprint.
  if (a > 4.34 && t < 0 && -t < wingLength && u < 0 && -u < wingDepth) {
    const along = -t,
      depth = -u
    if (along >= stairDivider && depth < stairEnd)
      return { y: stairHeight(depth), covered: true, record: stairCard }
    if (along > rightEntry && depth > rightRail)
      return { y: upperDeck, covered: true, record: upperReading }
    if (depth <= rightRail) return { y: libraryDeck, covered: true, record: stairCard }
  }
  const left = a < -4.34 && u > 0 && u < wingLength && t > 0 && t < wingDepth
  const middle = Math.abs(a) < 4.34 && b >= -16.96 && b <= -1
  const porch = Math.abs(a) < 5.61 && b > -1 && b < 3.25
  if (!left && !middle && !porch) return
  return { y: porch ? 0.128 : libraryDeck, covered: true, record: left ? reading : entrance }
}
