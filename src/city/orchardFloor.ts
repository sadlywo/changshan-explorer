import type { Pose } from '../save/game.ts'
import type { RecordCard } from './oldRecord.ts'

const garden: RecordCard = {
  name: '常山书画院 · 竹篱小院',
  detail:
    '旧照中的院门关着。灰砖门套、黑底题匾、铁闩和竹篱都有迹可循。沿石板路进画室，到长案前可以试笔。',
  source: '江上清风1961《常山书画院》 · 2015 年',
  confidence: '院门参考实景，院内布局为创作',
}
export const studio: RecordCard = {
  ...garden,
  name: '常山书画院 · 画室',
  detail:
    '两边的立轴和中间的山水长卷都是为游戏绘制的。走到长案前，试试用浓淡两种墨色画出常山的山形，再落一方朱印。',
}
const market: RecordCard = {
  name: '胡柚交易中心 · 鲜果厅',
  detail:
    '旧楼的上层有弧形排窗，转角处的弧形店面上方是一条红色灯带。顺着地面的绿砖走到电子秤前，可以买一袋胡柚。',
  source: '江上清风1961《常山胡柚交易中心》 · 2015 年',
  confidence: '沿街楼面参考旧照，果厅与交易为游戏设计',
}
export const scale: RecordCard = {
  ...market,
  name: '胡柚交易中心 · 过秤台',
  detail: '从左边的周转筐里挑鲜果，过秤之后装袋。这里的果重、价格与售卖方式只用于游戏。',
}

type Interior = { y: number; covered: boolean; record: RecordCard; activity?: 'brush' | 'fruit' }
function relative(o: Pose | undefined, x: number, z: number, limit: number) {
  if (!o || Math.abs(x - o.x) > limit || Math.abs(z - o.z) > limit) return
  const c = Math.cos(o.a),
    s = Math.sin(o.a)
  return { u: (x - o.x) * c - (z - o.z) * s, v: (x - o.x) * s + (z - o.z) * c }
}
export function academyAt(
  o: Pose | undefined,
  x: number,
  z: number,
  elevation: number,
): Interior | undefined {
  const p = relative(o, x, z, 16)
  if (!p) return
  const { u, v } = p,
    w = Math.abs(u)
  if (w < 1.61 && v > 4.49 && v < 7.11) {
    const h = 0.305 * Math.min(1, (7.11 - v) / 0.57, (v - 4.49) / 0.8)
    return { y: elevation + 0.12 + h, covered: v < 6.43 && v > 5.25, record: garden }
  }
  if (w >= 9.86 || v <= -7.25 || v >= 5.6) return
  const hall = w < 7.35 && v < -0.85 && v > -6.75
  return {
    y: elevation + (hall ? 0.249 : w < 2 && v < -0.37 && v > -0.85 ? 0.194 : 0.15),
    covered: hall || (w < 7.7 && v < -0.24),
    record: hall ? studio : garden,
    activity: hall && w < 2.07 && v < -2.02 && v > -4.13 ? 'brush' : undefined,
  }
}

export function citrusAt(o: Pose | undefined, x: number, z: number): Interior | undefined {
  const p = relative(o, x, z, 17)
  if (!p) return
  const { u, v } = p
  if (
    v < -11 ||
    Math.abs(u) > 10.8 ||
    (v > -0.8 && Math.abs(u) > 9.95) ||
    (v > 3.38 && u * u + (v + 4) ** 2 > 12.62 ** 2)
  )
    return
  const counter = Math.abs(u) < 2.41 && v < -2.25 && v > -4.68
  return {
    y: 0.166,
    covered: true,
    record: counter ? scale : market,
    activity: counter ? 'fruit' : undefined,
  }
}
