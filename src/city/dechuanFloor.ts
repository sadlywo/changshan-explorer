import type { Pose } from '../save/game'

export const yard = 0.198,
  sill = 0.362,
  front = 16

// Game heights. The original threshold has no surveyed dimension.
export function dechuanHeight(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 24 || Math.abs(z - p.z) > 24) return
  const dx = x - p.x,
    dz = z - p.z,
    c = Math.cos(p.a),
    s = Math.sin(p.a)
  const u = Math.abs(dx * c - dz * s),
    v = dx * s + dz * c
  if (u > 13.4 || v > 17.97 || v < -16.8) return
  if (v < front - 0.6) return yard
  if (v < front + 0.15 && u > 1.2) return
  if (u > 1.2 || v > front + 0.9) return 0.128
  // Interpolate over shallow worn steps on both sides of the lintel.
  if (v < front) return yard + (sill - yard) * Math.min(1, (v - front + 0.6) / 0.46)
  return 0.128 + (sill - 0.128) * Math.min(1, (front + 0.9 - v) / 0.75)
}

// The local history describes both warehousing and lodging but gives no
// floor plan. The two side bays are interpretive, not measured rooms.
const source = '《今日常山》2023 年 5 月 17 日第 4 版'
const confidence = '商行用途有据，房间与陈设推演'
export const guestRoom = {
  name: '德川行 · 商客房',
  source,
  confidence,
  detail:
    '德川行也接待来往商客。床帐、洗脸架和收纳行李的木箱是按用途布置的。可在此免费歇到下一个时段。',
}
const store = {
  name: '德川行 · 货仓',
  source,
  confidence,
  detail:
    '这座商行曾经储存货物。货架、茶箱、布包和搬运工具用于呈现货栈生活，其种类和存放位置未经实物核对。',
}
const counter = {
  name: '德川行 · 货栈柜台',
  source,
  confidence,
  detail:
    '地方文章记载商行使用了一百六十多根木柱。游戏只表现部分可见柱廊。回到中厅可往两侧参观货仓和商客房。',
}
export function merchantAt(p: Pose | undefined, x: number, z: number) {
  if (!p) return
  const dx = x - p.x,
    dz = z - p.z
  if (Math.abs(dx) > 19 || Math.abs(dz) > 19) return
  const c = Math.cos(p.a),
    s = Math.sin(p.a),
    u = dx * c - dz * s,
    v = dx * s + dz * c
  const w = Math.abs(u)
  if (w > 7.364 || v > 15.972 || v < -12.035) return
  if (v >= -3.323 && v <= 3.641)
    return { covered: true, record: w > 2.205 ? (u > 0 ? guestRoom : store) : undefined }
  if (v <= -8.551) return { covered: true, record: w < 2.2 && v < -9.01 ? counter : undefined }
  if (v >= 9.15 || w > 5.27) return { covered: true, record: undefined }
}
