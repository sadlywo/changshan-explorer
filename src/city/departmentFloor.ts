import type { Lot } from './types'
import type { RecordCard } from './oldRecord'

// This gallery occupies a strip behind the ground-floor counters. It has a
// single walkable surface at each u,v. Save files still need only a planar pose.
export function departmentLayout(w: number, d: number, h: number) {
  if (w < 15 || w > 16 || d < 11.9 || d > 12.5 || h < 14.6 || h > 15.4) return
  const back = -d * 0.5
  return {
    back,
    wall: -2.68,
    start: 3.78,
    side: -w * 0.5,
    divider: -w * 0.5 + 2.331,
    top: h * 0.29 + 0.192,
    steps: 24,
  }
}
const landing: RecordCard = {
  name: '百货大楼 · 楼梯间',
  source: '常山旅游《岁月从不败宝地》第 4 图',
  confidence: '楼梯位置与构造为游戏设计',
  detail: '老照片只拍到十字街口一面。游戏在店内左侧加了一列楼梯，通往二楼的布匹柜台和钟表柜台。',
}
const cloth: RecordCard = {
  name: '百货大楼 · 布匹柜台',
  source: '常山旅游《岁月从不败宝地》第 4 图',
  confidence: '二层与货品为游戏推演',
  detail:
    '旧照中的整面广告遮住了二层正面，楼内格局无从确认。这里摆出成卷布匹、木尺和折好的布样，供游览留影。',
}
const clocks: RecordCard = {
  name: '百货大楼 · 钟表柜台',
  source: '常山旅游《岁月从不败宝地》第 4 图',
  confidence: '侧窗参考旧照，室内推演',
  detail:
    '从转角看，老楼侧翼向外凸出。游戏在这里留出朝街的侧窗，窗边的钟表陈列与老楼原有业态未能核实。',
}
export function departmentAt(lot: Lot, u: number, v: number) {
  const p = departmentLayout(lot[3], lot[4], lot[5])
  if (!p) return
  if (v < p.wall) return { y: p.top, record: u > 0.428 ? clocks : cloth }
  if (u < p.divider && v < p.start) {
    return { y: 0.12 + ((p.top - 0.12) * (p.start - v)) / (p.start - p.wall), record: landing }
  }
}
