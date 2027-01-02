import type { Pose } from '../save/game.ts'
import type { RecordCard } from './oldRecord.ts'

export const middleFloor = 0.205
export const rearFloor = 0.227

const entry: RecordCard = {
  name: '程氏民居',
  source: '北门历史文化街区保护规划，第39、65页',
  confidence: '登记信息和院落轮廓有据',
  detail: '新建巷程宅在规划中登记为两层木构坡顶民居。宅门形制、门额及通行尺度为游戏推演。',
}
const middle: RecordCard = {
  name: '程氏民居 · 中厅',
  source: '常山传媒，北门历史文化街区二期修缮报道',
  confidence: '修缮工艺有据，陈列推演',
  detail:
    '报道提到程宅和方文彬故居的木梁修补与石灰浆勾缝。两侧展示的木料和工具是为介绍这些工艺而布置的。',
}
const rear: RecordCard = {
  name: '程氏民居 · 正厅',
  source: '北门历史文化街区保护规划，第39、51、65页',
  confidence: '院落布局参考图示，室内推演',
  detail: '后天井尽头的正厅设有条案、座椅和书桌。没有核实程宅原有家具的位置、样式和数量。',
}

export function chengAt(site: Pose | undefined, x: number, z: number) {
  if (!site) return
  const dx = x - site.x,
    dz = z - site.z
  if (Math.abs(dx) > 21 || Math.abs(dz) > 21) return
  const cos = Math.cos(site.a),
    sin = Math.sin(site.a)
  const u = Math.abs(dx * cos - dz * sin),
    v = dx * sin + dz * cos
  if (u > 7.11 || v < -18.288 || v > 18.384) return
  // Open-to-sky rectangles bounded by the actual eaves. The galleries stay dry.
  const open = u < 2.845 && ((v > 4.6475 && v < 9.712) || (v < -4.6475 && v > -9.92))
  // Keep the original souvenir area in the front court available.
  const stamp = u * u + (v - 7) ** 2 < 4.2 ** 2
  const record = stamp ? undefined : v < -4.6475 ? rear : v < 4.6475 ? middle : entry
  const y = v < -10.411 ? rearFloor : Math.abs(v) < 3.934 ? middleFloor : 0.133
  return { covered: !open, record, y }
}
