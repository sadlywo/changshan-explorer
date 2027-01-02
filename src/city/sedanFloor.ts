import type { Pose } from '../save/game'
import type { RecordCard } from './oldRecord.ts'
import type { LocalBox } from './landmarkShapes'

type House = {
  center: number
  width: number
  rear: number
  front: number
  roof: number
  gap: number
  name: string
  record: RecordCard
}
const source = '北门保护规划，附表四及现状图 12、13、保护区划图 24'
const confidence = '木构、层数和相邻关系有据，开间及陈设推演'
// West to east in the survey diagram. Dimensions are fitted to the game
// block. An individual address does not establish a present-day tenant.
export const lanternHouse: House = {
  center: -11.87,
  width: 10.91,
  rear: -5.94,
  front: 3.01,
  roof: 6.37,
  gap: 2.46,
  name: '前进弄 3 号',
  record: {
    name: '前进弄 3 号民居',
    source,
    confidence,
    detail:
      '图上这栋木构坡顶民居紧邻花轿行。规划列有宫灯制作技艺，室内借此布置制灯工位，未查到原屋住户制灯的记录。',
  },
}
export const bridal: House = {
  center: 0,
  width: 11.67,
  rear: -6.42,
  front: -0.86,
  roof: 6.94,
  gap: 3.16,
  name: '花轿行',
  record: {
    name: '大街 25 号花轿行',
    source,
    confidence,
    detail:
      '图上的两翼环抱一处向街侧敞开的空地。轿身、红帘、抬杠与金色花饰是按江南婚俗设计的展陈，未找到本行旧轿实物。',
  },
}
export const eastHouse: House = {
  center: 12.13,
  width: 11.45,
  rear: -6.16,
  front: 5.22,
  roof: 6.55,
  gap: 2.04,
  name: '大街 22 号',
  record: {
    name: '大街 22 号民居',
    source,
    confidence,
    detail:
      '规划调查时登记为闲置的二层木构坡顶民居。游戏保留空置感，用条凳、木梯和待修的窗扇展示木构细节，开放范围不代表实际使用情况。',
  },
}
export const houses = [lanternHouse, bridal, eastHouse]
export const wingInner = 2.21,
  wingFront = 5.98
export const passage = -7.83
export const setback = 3.64
export const hallLevel = 0.213
export const chair: LocalBox = [0, -3.68, 4.89, 1.47, 2.72]
export const work: LocalBox = [-15.76, -1.714, 1.66, 4.04, 1.18]
export const sample: LocalBox = [-8.74, -2.99, 2.38, 1.13, 1.12]
export const workStool: LocalBox = [-14.394, -2.491, 0.528, 0.55, 0.59]
export const ladder: LocalBox = [16.427, -2.238, 1.33, 0.78, 3.24]
export const joinery: LocalBox = [8.841, -3.927, 2.99, 1.08, 1.154]
export const seat: LocalBox = [9.298, 2.692, 2.31, 0.487, 0.685]
export const atrium: LocalBox = [11.123, -0.649, 2.53, 2.35, 0.364]
export const westernPier: LocalBox = [-1.709, 5.812, 0.591, 0.49, 0.629]
export const easternPier: LocalBox = [1.709, 5.812, 0.591, 0.49, 0.629]
const stacked: LocalBox = [16.314, 2.575, 2.507, 0.981, 0.891]
export const furniture = [
  stacked,
  chair,
  work,
  sample,
  workStool,
  ladder,
  joinery,
  seat,
  atrium,
  westernPier,
  easternPier,
] as const
export function sedanAt(p: Pose | undefined, x: number, z: number) {
  if (!p) return
  const dx = x - p.x,
    dz = z - p.z
  if (Math.abs(dx) > 26 || Math.abs(dz) > 26) return
  const c = Math.cos(p.a),
    s = Math.sin(p.a),
    u = dx * c - dz * s,
    v = dx * s + dz * c
  if (v < -6.42 || v > wingFront) return
  if (Math.abs(u) < wingInner && v >= bridal.front) {
    return { y: 0.145, covered: v < bridal.front + 0.53 || Math.abs(u) > 1.829, record: bridal.record }
  }
  for (const h of houses) {
    if (Math.abs(u - h.center) > h.width / 2 || v < h.rear || v > h.front) continue
    const sky =
      h === eastHouse &&
      Math.abs(u - atrium[0]) < atrium[2] / 2 &&
      Math.abs(v - atrium[1]) < atrium[3] / 2
    return { y: hallLevel, covered: !sky, record: h.record }
  }
}
