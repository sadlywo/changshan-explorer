import type { Pose } from '../save/game'
import type { RecordCard } from './oldRecord'
const stepStart = 9.754
export const landing = 0.632
export const northReading = {
  name: '南孔书屋 · 后堂',
  side: 1,
  z: -1.4,
  confidence: '门内局部可见，纵深推演',
  source: '潮新闻 · 北门街区图 13、常山五一活动预告',
  detail:
    '照片能看到门内木椅和浅色横牌。阅读桌与折纸桌的位置为推演，蝴蝶取意于北门南孔书屋的立夏折纸活动。',
} satisfies RecordCard & { side: number; z: number }
export const northRooms = [
  {
    name: '济时医馆',
    side: -1,
    z: 0.02,
    confidence: '正面照片，院内推演',
    source: '潮新闻 · 北门街区图 14',
    detail:
      '2025 年照片里，门洞两侧竖匾夹着暗红门额，檐口有上下两道瓦。穿门能看见天井深处的格窗。磨损、砖色和院深按照片推演。',
  },
  {
    name: '中医文创馆',
    side: -1,
    z: -6.64,
    confidence: '同一立面照片',
    source: '潮新闻 · 北门街区图 14',
    detail:
      '医馆右柱接一条白墙，木铺左侧四列白字写在门板上，入口偏右。前沿石阶压低以便步行，板材、抽屉和展台为推演。',
  },
  {
    name: '济时造物局',
    side: -1,
    z: -10.46,
    confidence: '侧翼照片，尾字辨读',
    source: '潮新闻 · 北门街区图 14',
    detail:
      '木铺向街边凸出，侧挂「药食同源」画幅，柱脚落在石沿上。门额末字暂读作「局」。照片右侧出画，远端檐口和室内按游览尺度补建。',
  },
  {
    name: '南孔书屋',
    side: 1,
    z: -1.4,
    confidence: '室内照片，外檐推演',
    source: '潮新闻 · 北门街区图 13',
    detail: '白墙石门、盆栽、木梁和胡柚文创柜参考内景。沿对联之间的三级石阶可进后堂阅读。',
  },
  {
    name: '非遗活态馆',
    side: 1,
    z: -8.32,
    confidence: '室内照片，按比例缩小',
    source: '潮新闻 · 北门街区图 12',
    detail: '暖色竹椅、方桌、红色台栏和顶上龙饰参考内景。台上用原创戏曲脸谱代替演出影像。',
  },
  northReading,
] satisfies (RecordCard & { side: number; z: number })[]
export function northAt(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 22 || Math.abs(z - p.z) > 22) return
  const dx = x - p.x,
    dz = z - p.z,
    u = dx * Math.cos(p.a) - dz * Math.sin(p.a),
    v = dx * Math.sin(p.a) + dz * Math.cos(p.a)
  if (u >= 10.4 && u < 20.96 && v > -4.86 && v < 2.02) return northReading
  if (v < -11.88 || v > 2.06 || Math.abs(u) > 12.2) return
  if (u > 4.57) return northRooms[v < -4.85 ? 4 : 3]
  if (u < -4.67 || (u < -3.67 && v < -7.74)) return northRooms[v > -1.96 ? 0 : v > -7.74 ? 1 : 2]
}

// Called in a northAt interior. The three treads rise by 0.124 m each;
// interpolate across the nosings so the camera glides when walking both ways.
export function northHeight(p: Pose | undefined, x: number, z: number): number {
  if (!p) return 0.12
  const dx = x - p.x,
    dz = z - p.z,
    u = dx * Math.cos(p.a) - dz * Math.sin(p.a),
    v = dx * Math.sin(p.a) + dz * Math.cos(p.a)
  if (u < 0) return 0.236
  if (v <= -4.86 || u <= stepStart) return 0.26
  if (u >= 10.4) return landing
  return Math.abs(v + 1.4) < 0.96
    ? 0.26 + ((landing - 0.26) * (u - stepStart)) / (10.4 - stepStart)
    : 0.26
}
