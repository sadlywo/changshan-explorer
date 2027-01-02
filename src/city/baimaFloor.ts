import type { Pose } from '../save/game.ts'
import type { CityData } from './types.ts'
import type { RecordCard } from './oldRecord.ts'

// Along-road distances are relative to the Baima / Daqiao junction. Derive the
// heading and setback in each edition. Never splice the input or re-site an inn.
export function baimaBlock(data: CityData): CityData {
  const pie = data.places.find(([k]) => k === 'pie')
  if (!pie || data.places.some(([k]) => k === 'aifei')) return data
  const a = pie[3],
    c = Math.cos(a),
    s = Math.sin(a)
  const strip = data.buildings.filter(([x, z, yaw, , , , kind, street]) => {
    const u = x * c - z * s,
      v = x * s + z * c
    return (
      street === '白马路' &&
      kind === 'shop' &&
      Math.abs(yaw - a) < 0.01 &&
      u > 90 &&
      u < 149 &&
      v < -11 &&
      v > -20
    )
  })
  if (strip.length !== 4) return data
  const u = 121.4,
    v = data.edition === 'illustration' ? -15.85 : -15.47
  return {
    ...data,
    buildings: data.buildings.filter((l) => !strip.includes(l)),
    places: [...data.places, ['aifei', u * c + v * s, v * c - u * s, a, 50.4, 10.4]],
  }
}

const source = '首旅如家 · 衢州常山白马广场店，2026 年开业图集'
const confidence = '楼面和室内陈设参考店方实拍，位置、尺寸与楼层动线为推估'
function card(name: string, detail: string): RecordCard {
  return { name, detail, source, confidence }
}
const lobby = card(
  '艾扉酒店 · 大堂',
  '白马路 76 幢，门外是方格铜色雨棚。进门右手是前台，里面有整墙书架和发光天井。沿左后方的楼梯上二楼，可进 201 室和洗衣房。',
)
const stairs = card(
  '艾扉酒店 · 楼梯',
  '从这里上楼。楼梯与楼层关系为游戏设计，实景图只能确认楼内有电梯和走廊。',
)
const corridor = card(
  '艾扉酒店 · 二楼',
  '暖橙和雾蓝分列走廊两侧，沿着灯带走。第一扇敞开的门是 201 室，下一间可以看洗衣机与挂衣架。',
)
export const baimaGuest = card(
  '艾扉酒店 · 201 室',
  '窗下的圆桌、吊灯、叠层灯槽和床尾的电视参照店方客房实拍。房号为游戏编号。休息后可从窗边看看白马路，再沿原路下楼。',
)
const laundry = card(
  '艾扉酒店 · 洗衣房',
  '照片里两组洗烘设备嵌入木柜，旁边留出挂衣和熨烫的地方。门外向左回到楼梯。',
)
const grocery = {
  ...card(
    '白马路 · 街角杂货',
    '看铜色雨棚左边，绿色遮篷下有一间窄铺。门前的箱装饮品、两侧高货架取自照片，铺内的零食、酱菜与茶叶按游戏布置。',
  ),
  confidence: '仅核到邻铺外景，招牌、商品与室内为创作',
}
const red = {
  ...card(
    '白马路 · 柚香茶礼',
    '这间店有朱红色的门框和一长排橱窗。我们在店内陈列了常山胡柚、茶罐与礼盒。出门向右，顺着铜色雨棚可以找到酒店。',
  ),
  confidence: '仅核到红色外框和橱窗，店名、业态与室内为创作',
}

export const base = 0.188,
  rise = 4.36,
  top = base + rise,
  flight = 6.96,
  steps = 24
export function baimaAt(o: Pose | undefined, x: number, z: number) {
  if (!o || Math.abs(x - o.x) > 28 || Math.abs(z - o.z) > 28) return
  const c = Math.cos(o.a),
    s = Math.sin(o.a),
    u = (x - o.x) * c - (z - o.z) * s,
    v = (x - o.x) * s + (z - o.z) * c
  if (v > 5.27 || v < -5.2 || u < -16.2 || u > 21.6) return
  if (v < -1.52 && u < 1.8) {
    if (u <= 1.8 - flight) return { record: corridor, y: top }
    return { record: stairs, y: base + (rise * (1.8 - u)) / flight }
  }
  if (u < -5.4) return { record: u < -10.8 ? laundry : baimaGuest, y: top }
  if (u < -1.8) return { record: grocery, y: base }
  if (u > 14.4) return { record: red, y: base }
  if (u > 1.8 && u < 10.8) return { record: lobby, y: base }
}
