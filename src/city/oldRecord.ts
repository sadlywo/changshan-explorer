import type { Network } from './network.ts'
import type { Lot } from './types.ts'
// The two sides of Dajie and Hongqi Jie reuse a few building types. Give
// the tenants different signs, goods and workshop equipment on either side.
export function trader(id: number, w: number, road: string) {
  if (id < 0) return -id
  const west = road === '大街'
  switch (id) {
    case 1:
      return west ? 1 : 20
    case 2:
      return west ? 2 : 21
    case 3:
      return w < 11 ? 3 : 22
    case 4:
      return west ? 23 : 4
    case 5:
      return west ? 24 : 5
    case 6:
      return west ? 6 : w < 11 ? 25 : 27
    case 7:
      return west ? 7 : w < 9 ? 26 : 28
    default:
      return id
  }
}

// Merchants 20–28 use variants of the numbered shopfront structures.
export function shopType(shop: number) {
  return shop < 9 ? shop : [1, 2, 3, 4, 5, 6, 7, 6, 7][shop - 20]
}
export type RecordCard = { name: string; source: string; detail: string; confidence: string }
const cards: Record<number, [string, string, string, string]> = {
  0: [
    '天马照相馆',
    '浙江日报《小城时光机》',
    '美丽照相馆早年用过红布木座机，后来也做彩色扩印。这里的招牌和影棚按故事设计，可给游戏角色拍一张纪念照。',
    '店史有据，门面推演',
  ],
  1: [
    '老西门贡面',
    '澎湃新闻·常山早餐图',
    '蒸笼、碗面取材于常山早餐图。图中早餐在文峰东路，不能据此确认西门店址。',
    '餐食参考，店面推演',
  ],
  2: [
    '三衢胡柚行',
    '北门保护规划·大街22号民居',
    '借用两层木构、坡顶。果行是游戏设定，未把民居认作店铺。',
    '建筑类型参考',
  ],
  3: [
    '大众理发',
    '维基共享资源·常山人民路',
    '参考旧楼外挑阳台和防盗窗。理发椅和灯柱为游戏陈设。',
    '异街参考',
  ],
  4: [
    '南货店',
    '常山横街回忆文章、人民路街景',
    '横街曾聚集南货店。连排阳台参考人民路旧楼，未找到此店门面照片。',
    '业态参考',
  ],
  5: [
    '竹器作坊',
    '常山今昔·1992年购物中心旧址',
    '按老照片塑造并列双山墙、脊下气窗和高门洞，竹器作坊是再利用设想。',
    '旧照参考，业态推演',
  ],
  6: [
    '济民药铺',
    '澎湃新闻·北门街夜景',
    '两端木栏、外挑支架、灯笼借鉴北门街，药柜和商号为游戏陈设。',
    '街景参考',
  ],
  7: [
    '修配锁匙',
    '维基共享资源·方文彬故居东门',
    '参考门罩翘角、旧墙及相邻卷帘。此处为街边修锁铺，非故居原址。',
    '门楼细部参考',
  ],
  8: [
    '百货大楼',
    '常山今昔·十字街口旧照',
    '斜角四柱三窗、左侧空调和伸出的侧翼有旧照。广告画和内柜为原创。',
    '原楼旧照，尺度估算',
  ],
  20: [
    '红旗面馆',
    '澎湃新闻·常山小城微旅行',
    '参考当地贡面、蒸点摆法，双开间瓦顶和食桌位置按游戏动线补足。',
    '餐食参考，店面推演',
  ],
  21: [
    '柚香果饮',
    '澎湃新闻·常山味道果饮门面',
    '参考灰底黄字、右侧橙框及卷帘。店名、开门位置和室内为游戏设计。',
    '照片参考，位置推演',
  ],
  22: [
    '春风发艺',
    '维基共享资源·常山人民路',
    '中央两开间阳台与外机参照住宅照片，红篷和店内镜台为创作。',
    '异街参考',
  ],
  23: [
    '大街食品店',
    '浙江在线·白马公园周边实拍',
    '浅色横招、红褐墙裙和金属卷帘借自公园边街角。照片未指认这家店。',
    '异街参考',
  ],
  24: [
    '青篾坊',
    '北门保护规划·大街25号花轿行',
    '借用两层木构坡顶，竹编与花轿展示为游戏演绎，未核原铺招牌。',
    '建筑类型参考',
  ],
  25: [
    '三衢茶庄',
    '澎湃新闻·北门街白天街景',
    '借用深色木栏、挑檐和白墙。茶席与格窗分布为游戏布置。',
    '街景参考',
  ],
  26: [
    '精修钟表',
    '维基共享资源·常山人民路',
    '参考临街窗框、雨管和墙面水痕，未找到该钟表铺的原型照片。',
    '街景细部参考',
  ],
  27: [
    '红旗布店',
    '浙江在线·白马公园周边实拍',
    '外机成排、金属折帘参考公园街角。布匹柜和商号为原创。',
    '异街参考',
  ],
  29: [
    '小满花店',
    '北门保护规划 · 现状图 12、13',
    '大街北侧东端可见向北折的圆角平顶楼，图例为六层及以上。这里取六层，花店和室内均为创作。',
    '楼体轮廓有据，铺面推演',
  ],
  28: [
    '老式修伞',
    '维基共享资源·德川行东门',
    '取材灰砖墙脚、门罩和明线。修伞铺为游戏设定，德川行另有专门模型。',
    '门楼细部参考',
  ],
}
export function oldRecord(net: Network, lot: Lot): RecordCard {
  const slot = net.shopRooms.get(lot)
  const info = slot === undefined ? undefined : cards[trader(slot, lot[3], lot[7])]
  if (!info)
    return {
      name: lot[7] || '老城街屋',
      source: '暂无单栋资料',
      detail: '该处按街区风貌补建。',
      confidence: '待核对',
    }
  const [name, source, detail, confidence] = info
  return {
    name,
    source,
    detail,
    confidence: net.data.edition === 'local' ? confidence + '，地块配对待核' : confidence,
  }
}
