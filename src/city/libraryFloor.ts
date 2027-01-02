import type { Pose } from '../save/game.ts'
import type { RecordCard } from './oldRecord.ts'

export const libraryDeck = 0.178
export const wingLength = 23.6,
  wingDepth = 9.64,
  wingAxis = -7
const entrance: RecordCard = {
  name: '人民路老图书馆',
  source: '维基共享资源《常山图书馆》',
  detail: '老照片中两翼在内角相接，屋顶能辨认图书馆和档案字样。门洞尺寸、玻璃门与借阅台为游戏推演。',
  confidence: '楼体参照旧照，室内为游戏设计',
}
export const reading: RecordCard = {
  name: '老图书馆 · 外借区',
  source: '衢州发布，2017 年科普基地介绍',
  detail:
    '人民路119号老馆的一楼设有外借区和展厅，正式阅览室在二楼。游戏在一楼窗边加了试读席，桌椅、书架位置为推演。',
  confidence: '窗位参考旧照，陈设为推演',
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
  const left = a < -4.34 && u > 0 && u < wingLength && t > 0 && t < wingDepth
  const middle = Math.abs(a) < 4.34 && b >= -16.96 && b <= -1
  const porch = Math.abs(a) < 5.61 && b > -1 && b < 3.25
  if (!left && !middle && !porch) return
  return { y: porch ? 0.128 : libraryDeck, covered: true, record: left ? reading : entrance }
}
