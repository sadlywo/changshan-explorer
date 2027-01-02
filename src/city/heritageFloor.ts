import type { RecordCard } from './oldRecord.ts'
import type { Pose } from '../save/game'

export const treads = 4,
  tread = 0.272,
  rise = 0.073,
  stairBase = 0.13,
  stairTop = 10.524
export const sillTop = 0.575,
  sillZ = 10.44,
  courtyardFloor = 0.191

export const crossZ = 4.39
export const crossHalf = 0.93
export const rearDoor = 1.94
export const rearHalf = 0.834

const published = '《今日常山》2022 年 7 月 29 日第 4 版'
const kitchen: RecordCard = {
  name: '方文彬故居 · 北厨',
  source: published,
  confidence: '厨房方位有据，灶台和器具推演',
  detail:
    '地方记述中，前廊北侧过门连接厨房。灶上的蒸笼、木案和水缸是游戏布置。穿过天井向南可走到上水三弄。',
}
const lane: RecordCard = {
  name: '方文彬故居 · 南侧门',
  source: published,
  confidence: '侧门去向有据，巷道形态推演',
  detail: '前廊南门通上水三弄，北门通厨房。游戏将南侧通道缩短，石板、门扇与转角尺度为推演。',
}
const rear: RecordCard = {
  name: '方文彬故居 · 后进',
  source: published,
  confidence: '三进格局有据，陈设推演',
  detail:
    '从正厅穿圆门、经后天井可到后进。两扇开门、书案、笔架和木椅为游戏布置，没有证据能确定这里原先用作书房。',
}
const hall: RecordCard = {
  name: '方文彬故居 · 正厅',
  source: published,
  confidence: '空间关系有据，装饰推演',
  detail:
    '东门、前天井、正厅和后进沿轴线分布。穿过圆门，从茶案两边进入后进。木作纹样和院落尺寸仍待核实。',
}
const court: RecordCard = {
  name: '方文彬故居 · 前天井',
  source: published,
  confidence: '走向有据，细部推演',
  detail: '面向圆门，右手边通往厨房，左手边可以走到上水三弄。抬头看檐下的木雕和弧形卷棚。',
}

export function heritageAt(p: Pose | undefined, x: number, z: number) {
  if (!p) return
  const dx = x - p.x,
    dz = z - p.z
  if (Math.abs(dx) > 17 || Math.abs(dz) > 17) return
  const c = Math.cos(p.a),
    s = Math.sin(p.a),
    u = dx * c - dz * s,
    v = dx * s + dz * c
  if (u >= 5.3 && u <= 10.61 && v >= 1.57 && v <= 8.98) return { covered: true, record: kitchen }
  if (Math.abs(v - crossZ) < crossHalf + 0.025 && Math.abs(u) > 3.09 && Math.abs(u) < 10.73)
    return { covered: true, record: u < 0 ? lane : kitchen }
  if (v >= -11.36 && v < -7.06 && Math.abs(u) < 5.16) return { covered: true, record: rear }
  if (Math.abs(u) > 3.14 || v < -7.06 || v > 10.45) return
  if (v > 6.17) return Math.abs(u) < 1.147 ? { covered: true, record: undefined } : undefined
  if (v > 2.593) return { covered: v > 5.81 || v < 2.96 || Math.abs(u) > 2.91, record: court }
  if (v > -3.58) return { covered: true, record: hall }
  return { covered: v < -6.67 || v > -4.01 || Math.abs(u) > 2.91, record: rear }
}

/** Walking profile along the east entrance, from the street to the rear court. */
export function heritageHeight(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 14 || Math.abs(z - p.z) > 14) return
  const u = Math.abs((x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a))
  const v = (x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a)
  if (v < 6.17 || u > 3.13) {
    const here = heritageAt(p, x, z)
    if (!here) return
    if (here.record === lane && u > 9.58)
      return courtyardFloor - (courtyardFloor - 0.12) * Math.min(1, (u - 9.58) / 1.14)
    return courtyardFloor
  }
  if (v > stairTop + treads * tread) return
  if (v >= stairTop) {
    if (u > 1.116) return
    // A smooth gradient joins the risers, preventing camera shake.
    const stairs = stairBase + rise * (treads - (v - stairTop) / tread)
    const blend = Math.max(0, 1 - (v - stairTop) / tread)
    return stairs + blend * (sillTop - stairBase - rise * treads)
  }
  if (v >= sillZ - 0.765) {
    if (u > 1.116) return
    const t = Math.min(1, 1 + (v - sillZ) / 0.765)
    return courtyardFloor + (sillTop - courtyardFloor) * t * t * (3 - 2 * t)
  }
  return courtyardFloor
}
