import type { Pose } from '../save/game'
import type { RecordCard } from './oldRecord'
export const northRooms = [
  {
    name: '济时医馆',
    side: -1,
    z: 0.02,
    confidence: '正面照片，院内推演',
    source: '潮新闻 · 北门街区图 14',
    detail: '青砖券洞、两侧竖匾、红褐门额与瓦当据正面照片绘制。门后天井和内墙按游览尺度缩短。',
  },
  {
    name: '中医文创馆',
    side: -1,
    z: -6.64,
    confidence: '同一立面照片',
    source: '潮新闻 · 北门街区图 14',
    detail: '医馆右邻有一排竖板木门，白色题字，门洞靠右。展柜和抽屉位置为推演。',
  },
  {
    name: '药食同源展铺',
    side: -1,
    z: -10.46,
    confidence: '侧翼局部照片',
    source: '潮新闻 · 北门街区图 14',
    detail: '据照片中转角木铺与长方形墙画复原轮廓。铺名、进深和展台为游戏设定。',
  },
  {
    name: '南孔书屋',
    side: 1,
    z: -1.4,
    confidence: '室内照片，外檐推演',
    source: '潮新闻 · 北门街区图 13',
    detail: '从照片可见白墙石门、盆栽、露明木梁、靠墙书架和胡柚文创柜。后院仅重建到门内。',
  },
  {
    name: '非遗活态馆',
    side: 1,
    z: -8.32,
    confidence: '室内照片，按比例缩小',
    source: '潮新闻 · 北门街区图 12',
    detail: '暖色竹椅、方桌、红色台栏和顶上龙饰参考内景。台上用原创戏曲脸谱代替演出影像。',
  },
] satisfies (RecordCard & { side: number; z: number })[]
export function northAt(p: Pose | undefined, x: number, z: number) {
  if (!p || Math.abs(x - p.x) > 18 || Math.abs(z - p.z) > 18) return
  const dx = x - p.x,
    dz = z - p.z,
    u = dx * Math.cos(p.a) - dz * Math.sin(p.a),
    v = dx * Math.sin(p.a) + dz * Math.cos(p.a)
  if (v < -11.88 || v > 2.06 || Math.abs(u) > 12.2) return
  if (u > 4.57) return northRooms[v < -4.85 ? 4 : 3]
  if (u < -4.67 || (u < -3.67 && v < -7.74)) return northRooms[v > -1.96 ? 0 : v > -7.74 ? 1 : 2]
}
