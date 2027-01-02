import { dajieBlock, floristLot } from './dajie.ts'
import { academyAt, citrusAt } from './orchardFloor.ts'
import { libraryAt } from './libraryFloor.ts'
import { sedanAt, passage, setback } from './sedanFloor.ts'
import { departmentAt } from './departmentFloor.ts'
import { PlazaAccess } from './plazaFloor.ts'
import { mallRecord } from './mallFloor.ts'
import { shengliAt, shengliBlock } from './shengliFloor.ts'
import { westBlock, westAt } from './westFloor.ts'
import { eastBlock, eastAt, eastDiner } from './eastFloor.ts'
import { diningUnits, diningBlock, diningAt } from './diningFloor.ts'
import { baimaBlock, baimaAt } from './baimaFloor.ts'
import { northAt, northHeight } from './northFloor.ts'
import { oldRecord } from './oldRecord.ts'
import { stationHeight, inHall, mallHeight } from './stationFloor.ts'
import { templeAt } from './templeFloor.ts'
import { destinations } from './destinations.ts'
import { onHill, terraceRise } from './hillProfile.ts'
import { huoranHeight } from './tashanFloor.ts'
import { merchantAt, dechuanHeight } from './dechuanFloor.ts'
import type { CityData, Point, Road, Stop } from './types'
import { chengAt } from './chengFloor.ts'
import { heritageAt, heritageHeight } from './heritageFloor.ts'
import { terraceHeight } from './terrace.ts'
import { coreFronts } from './core.ts'
import { postHeight } from './postalFloor.ts'
import type { Pose } from '../save/game'

export function local(x: number, z: number, a: number, u: number, v: number) {
  return { x: x + u * Math.cos(a) + v * Math.sin(a), z: z - u * Math.sin(a) + v * Math.cos(a), a }
}
const titleRadius: Record<string, number> = {
  aifei: 12,
  eastBites: 9,
  eastStay: 9,
  ximen: 15,
  longmen: 9,
  steam: 10,
  riverPot: 13,
  laneSnack: 11,
  youxiang: 24,
  dazhong: 10,
  donglu: 10,
  sedan: 10.6,
  huayan: 26,
  cheng: 20,
  wugu: 14,
  gym: 32,
  station: 34,
  mall: 25,
  tangxi: 34,
  huoran: 6,
  academy: 10,
  citrus: 18,
  library: 18,
  lize: 18,
}
type Segment = { x: number; z: number; dx: number; dz: number; l: number; r: Road; a: number }
type Hit = { seg: Segment; d: number; x: number; z: number }
const cell = (x: number, z: number) => Math.floor(x / 50) * 10000 + Math.floor(z / 50)
export function project(s: Segment, x: number, z: number): Hit {
  const t = Math.min(s.l, Math.max(0, (x - s.x) * s.dx + (z - s.z) * s.dz))
  const px = s.x + t * s.dx,
    pz = s.z + t * s.dz
  return { seg: s, x: px, z: pz, d: Math.hypot(x - px, z - pz) }
}
export class Network {
  all: Segment[] = []
  grid = new Map<number, Segment[]>()
  water = new Map<number, Point[][]>()
  stops: Stop[] = []
  extraStops = new Map<string, number>()
  pitch = new Map<number, number>()
  hotel = new PlazaAccess(() => this.sites.mall)
  elevation(key: string) {
    return this.sites.tashanGate && (key === 'pagoda' || key === 'huoran' || key === 'academy')
      ? terraceRise
      : 0
  }
  expoAt(x: number, z: number) {
    const p = this.sites.expo
    if (!p || Math.abs(x - p.x) > 124 || Math.abs(z - p.z) > 124) return false
    const u = (x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a)
    const v = (x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a)
    return Math.abs(u) < 86 && Math.abs(v) < 80
  }
  sites: Record<string, Pose> = {}
  eateries: ReturnType<typeof diningUnits>
  dinerAt(x: number, z: number) {
    return diningAt(this.eateries, x, z)
  }
  diningKey(x: number, z: number) {
    const sh = shengliAt(this.sites, x, z)
    if (sh) return sh.key
    const west = westAt(this.sites, x, z)
    if (west) return west.key
    if (eastAt(this.sites, x, z)?.record === eastDiner) return 'eastBites'
    const key = this.dinerAt(x, z)?.key
    return key === 'duoyuan' ? undefined : key
  }
  spawn!: { person: Pose; bike: Pose; car: Pose }
  data: CityData
  fronts: ReturnType<typeof coreFronts>
  dajie: ReturnType<typeof dajieBlock>['profiles']
  shopRooms: ReturnType<typeof coreFronts>
  readonly facadeIds: number[]
  constructor(data: CityData) {
    const block = dajieBlock(data)
    this.dajie = block.profiles
    this.data = shengliBlock(westBlock(eastBlock(diningBlock(baimaBlock(block.data)))))
    // Replacing street lots must not reshuffle the procedural materials elsewhere.
    const ids = new Map(block.data.buildings.map((l, i) => [l, i]))
    this.facadeIds = this.data.buildings.map((l) => ids.get(l)!)
    this.fronts = coreFronts(this.data)
    this.shopRooms = new Map(this.fronts)
    for (const [lot, profile] of this.dajie) if (profile.round) this.shopRooms.set(floristLot(lot), -29)
    for (const [lot, slot] of this.fronts) {
      const [x, z, a, , d] = lot
      if (slot === 0) this.sites.oldtown = local(x, z, a, 0, d / 2)
      if (slot === 8) this.sites.corner = local(x, z, a, 0, d / 2)
    }
    for (const r of data.roads)
      for (let i = 1; i < r.p.length; i++) {
        const [x, z] = r.p[i - 1],
          [X, Z] = r.p[i],
          l = Math.hypot(x - X, z - Z)
        if (l < 0.01) continue
        const dx = (X - x) / l,
          dz = (Z - z) / l
        const s = { x, z, dx, dz, l, r, a: -Math.atan2(dz, dx) }
        this.all.push(s)
        for (
          let m = Math.floor((Math.min(x, X) - 53) / 50);
          m <= Math.floor((Math.max(x, X) + 53) / 50);
          m++
        )
          for (
            let n = Math.floor((Math.min(z, Z) - 53) / 50);
            n <= Math.floor((Math.max(z, Z) + 53) / 50);
            n++
          ) {
            const key = m * 10000 + n
            if (!this.grid.has(key)) this.grid.set(key, [])
            this.grid.get(key)!.push(s)
          }
      }
    for (const ring of data.banks)
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i],
          q = ring[(i + 1) % ring.length]
        for (
          let j = Math.floor(Math.min(p[1], q[1]) / 25);
          j <= Math.floor(Math.max(p[1], q[1]) / 25);
          j++
        ) {
          if (!this.water.has(j)) this.water.set(j, [])
          this.water.get(j)!.push([p, q])
        }
      }
    for (const [id, x, z, a] of this.data.places) this.sites[id] = { x, z, a }
    this.eateries = diningUnits(this.sites)
    const a = this.sites.bun.a
    const atCar = local(0, 0, a, -49.6, 0)
    const width = this.nearest(atCar.x, atCar.z)?.seg.r.w ?? 5.85
    this.spawn = {
      person: local(0, 0, a, -75.4, -7.75),
      bike: { ...local(0, 0, a, -65.9, 0.61 - width), a: a - Math.PI / 2 },
      car: { ...local(0, 0, a, -49.6, width - 1.03), a: a - Math.PI / 2 },
    }
    this.spawn.person.a = a - 0.98
    const add = (name: string, note: string, p: Pose) => this.stops.push({ name, note, ...p })
    const anchor = (id: string) => {
      const [x, z, a] = data.anchors[id]
      return { x, z, a }
    }
    const mark = (id: string, name: string, note: string, v: number) => {
      const { x, z, a } = this.sites[id]
      add(name, note, local(x, z, a, 0, v))
    }
    add('白马路', '清早吃一笼热包子', this.spawn.person)
    mark('park', '白马公园', '走进小广场留一张明信片，左侧长椅可以歇脚', 15.2)
    mark('pie', '巷口夹饼', '点一份现炸的夹饼', 2.65)
    mark('pavilion', '滨江路', '步道、江风与亭阁', 7.5)
    mark('beimen', '北门老街', '过观澜门，左右两侧可进书屋、医馆与非遗展馆', 28)
    mark('pagoda', '塔山公园', '探访文峰塔下的公园', this.sites.tashanGate ? 19.35 : 34)
    if (this.sites.tashanGate) this.pitch.set(5, 0.47)
    mark('wenfeng', '文峰广场', '沿喷泉走到天马前，制作明信片', 25)
    mark('museum', '南滨江路', '江畔公共文化建筑', 32)
    add('常山大桥', '沿双塔斜拉桥向北过江', anchor('bridge'))
    mark('gym', '紫港体育馆', '城东文教片区', 49)
    mark('mall', '东方广场', '外港大道沿线的商圈', 28)
    mark('station', '常山站', '站前广场，绕到侧面看列车', 42)
    add('金川大桥', '从江北回到老城', anchor('gold'))
    add('赵家坪', '天马路西段与居住街坊', anchor('west'))
    add('城南', '定阳南路与车站街区', anchor('south'))
    add('富足山大桥', '从东南面横穿江面', anchor('east'))
    add('新都大道', '城西工业片区', anchor('factory'))
    mark(
      'heritage',
      '方文彬故居',
      '由东门进天井，沿中轴看月洞门',
      data.edition === 'illustration' ? 13.69 : 18,
    )
    mark('wenchang', '文昌阁', '沿石阶登台，绕阁看飞檐与金刹', 41)
    const studio = this.sites.oldtown
    if (studio) {
      const lane = this.nearest(studio.x, studio.z)
      const distance = lane ? lane.d + lane.seg.r.w + lane.seg.r.s * 0.44 : 12.8
      mark('oldtown', '红旗街', '进照相馆拍黑白或彩色人像，沿街逛到百货大楼', distance)
    }
    const post = this.sites.post
    if (post)
      add(
        '邮政钟楼',
        '走进邮政大厅，邮筒旁可制明信片 · 形制待核',
        local(post.x, post.z, post.a, 3.9, 33.7),
      )
    const corner = this.sites.corner
    if (corner && data.edition === 'illustration') {
      const spot = local(corner.x, corner.z, corner.a, 20.1, 13.27)
      add('百货大楼', '进店后从左侧上楼，去布匹和钟表柜台', { ...spot, a: corner.a + 0.798 })
    }
    for (const {
      key,
      name,
      note,
      arrival: [u, v, pitch],
    } of destinations) {
      const q = this.sites[key]
      if (!q) continue
      const existing = this.stops.findIndex((s) => s.name === name)
      const i = existing >= 0 ? existing : this.stops.length
      this.extraStops.set(key, i)
      this.pitch.set(i, pitch)
      if (existing >= 0) this.stops[i] = { name, note, ...local(q.x, q.z, q.a, u, v) }
      else add(name, note, local(q.x, q.z, q.a, u, v))
    }
  }
  at(x: number, z: number) {
    return this.grid.get(cell(x, z)) || []
  }
  nearest(x: number, z: number, car = false, wide = false) {
    let best: Hit | undefined
    let bestScore = Infinity
    for (const s of wide ? this.all : this.at(x, z)) {
      if (car && !s.r.s) continue
      const p = project(s, x, z)
      const score = p.d - (car ? s.r.w : 0) + (wide && car && s.r.w < 3.6 ? 15 : 0)
      if (score < bestScore) {
        best = p
        bestScore = score
      }
    }
    return best
  }
  drive(x: number, z: number) {
    for (const s of this.at(x, z)) if (s.r.s && project(s, x, z).d < s.r.w - 0.76) return true
    return false
  }
  wet(x: number, z: number) {
    let inside = false
    for (const [[u, v], [U, V]] of this.water.get(Math.floor(z / 25)) || []) {
      if (v > z != V > z && x < ((U - u) * (z - v)) / (V - v) + u) inside = !inside
    }
    return inside
  }
  inside(x: number, z: number) {
    const [l, t, r, b] = this.data.bounds
    if (x <= l + 2 || x >= r - 2 || z <= t + 2 || z >= b - 2) return false
    if (
      stationHeight(this.sites.station, x, z) !== undefined ||
      mallHeight(this.sites.mall, x, z) !== undefined ||
      templeAt(this.sites.huayan, x, z) !== undefined ||
      this.expoAt(x, z) ||
      (this.sites.tashanGate && onHill(this.sites.pagoda, x, z))
    )
      return true
    const wet = this.wet(x, z)
    let near = false
    for (const s of this.at(x, z)) {
      const h = project(s, x, z)
      if (h.d < s.r.w + s.r.s - 0.25) return true
      if (h.d < 94) near = true
    }
    return near && !wet
  }
  shopAt(x: number, z: number) {
    for (const [lot, id] of this.shopRooms) {
      const [cx, cz, a, w, d] = lot,
        dx = x - cx,
        dz = z - cz
      if (Math.abs(dx) > w + d || Math.abs(dz) > w + d) continue
      const u = dx * Math.cos(a) - dz * Math.sin(a),
        v = dx * Math.sin(a) + dz * Math.cos(a)
      if (
        Math.abs(u) < w / 2 &&
        Math.abs(v) < d / 2 &&
        (id !== 8 || u + v < (w + d) * 0.5 - Math.min(w, d) * 0.45)
      )
        return { id, u, v, lot }
    }
  }
  workshopAt(x: number, z: number) {
    return (
      academyAt(this.sites.academy, x, z, this.elevation('academy')) ??
      citrusAt(this.sites.citrus, x, z)
    )
  }
  recordAt(x: number, z: number) {
    const roomCard = this.hotel.card(x, z)
    if (roomCard) return roomCard
    const shop = this.shopAt(x, z)
    if (shop) {
      if (shop.id === 8) {
        const floor = departmentAt(shop.lot, shop.u, shop.v)
        if (floor) return floor.record
      }
      return oldRecord(this, shop.lot)
    }
    return (
      shengliAt(this.sites, x, z)?.record ??
      mallRecord(this.sites.mall, x, z) ??
      westAt(this.sites, x, z)?.record ??
      eastAt(this.sites, x, z)?.record ??
      this.dinerAt(x, z)?.record ??
      baimaAt(this.sites.aifei, x, z)?.record ??
      this.workshopAt(x, z)?.record ??
      libraryAt(this.sites.library, x, z)?.record ??
      sedanAt(this.sites.sedan, x, z)?.record ??
      northAt(this.sites.beimen, x, z) ??
      chengAt(this.sites.cheng, x, z)?.record ??
      heritageAt(this.sites.heritage, x, z)?.record ??
      merchantAt(this.sites.dechuan, x, z)?.record
    )
  }
  indoors(x: number, z: number) {
    return (
      this.hotel.height(x, z) !== undefined ||
      inHall(this.sites, x, z) ||
      !!shengliAt(this.sites, x, z) ||
      !!westAt(this.sites, x, z)?.covered ||
      !!eastAt(this.sites, x, z)?.covered ||
      !!this.dinerAt(x, z) ||
      !!baimaAt(this.sites.aifei, x, z) ||
      !!this.shopAt(x, z) ||
      !!this.workshopAt(x, z)?.covered ||
      !!libraryAt(this.sites.library, x, z)?.covered ||
      !!sedanAt(this.sites.sedan, x, z)?.covered ||
      !!northAt(this.sites.beimen, x, z) ||
      !!chengAt(this.sites.cheng, x, z)?.covered ||
      !!heritageAt(this.sites.heritage, x, z)?.covered ||
      !!merchantAt(this.sites.dechuan, x, z)?.covered
    )
  }
  y(x: number, z: number) {
    const guest = this.hotel.height(x, z)
    if (guest !== undefined) return guest
    if (this.dinerAt(x, z) || shengliAt(this.sites, x, z)) return 0.174
    const interior =
      westAt(this.sites, x, z) ??
      eastAt(this.sites, x, z) ??
      baimaAt(this.sites.aifei, x, z) ??
      this.workshopAt(x, z) ??
      libraryAt(this.sites.library, x, z)
    if (interior) return interior.y
    const house = sedanAt(this.sites.sedan, x, z)
    if (house) return house.y
    const ch = chengAt(this.sites.cheng, x, z)
    if (ch) return ch.y
    const landing = stationHeight(this.sites.station, x, z) ?? mallHeight(this.sites.mall, x, z)
    if (landing !== undefined) return landing
    const room = northAt(this.sites.beimen, x, z)
    if (room) return northHeight(this.sites.beimen, x, z)
    const shop = this.shopAt(x, z)
    if (shop) return shop.id === 8 ? (departmentAt(shop.lot, shop.u, shop.v)?.y ?? 0.12) : 0.12
    const floor = templeAt(this.sites.huayan, x, z)
    if (floor !== undefined) return floor
    const hill = this.sites.tashanGate && onHill(this.sites.pagoda, x, z)
    if (hill) {
      return 0.12 + hill.up + huoranHeight(this.sites.huoran, x, z)
    }
    const terrace =
      dechuanHeight(this.sites.dechuan, x, z) ??
      postHeight(this.sites.post, x, z) ??
      terraceHeight(this.sites.wenchang, x, z) ??
      heritageHeight(this.sites.heritage, x, z)
    if (terrace !== undefined) return terrace
    let d = 2
    for (const s of this.at(x, z)) if (s.r.s) d = Math.min(d, project(s, x, z).d - s.r.w)
    return 0.035 + Math.min(1, Math.max(0, (d + 0.06) / 0.23)) * 0.085
  }
  title(x: number, z: number) {
    const shop = this.recordAt(x, z)
    if (shop) return shop.name
    const row = this.sites.sedan
    if (row && Math.abs(x - row.x - passage) < 1.28 && z - row.z > 9 && z - row.z < 26 + setback)
      return '大街花轿行'
    if (this.expoAt(x, z)) return '文化博览中心'
    if (this.sites.tashanGate) {
      const p = onHill(this.sites.pagoda, x, z)
      if (p && Math.abs(p.u) < 8 && p.v > 22) return '塔山公园大门'
      if (p && Math.hypot(p.u, p.v) < 10) return '文峰塔'
    }
    if (dechuanHeight(this.sites.dechuan, x, z) !== undefined) return '德川行'
    for (const [key, i] of this.extraStops) {
      const p = this.sites[key]
      const radius = titleRadius[key] ?? 9
      if (Math.hypot(x - p.x, z - p.z) < radius) return this.stops[i].name
    }
    const park = this.sites.park
    if (park) {
      const dx = x - park.x,
        dz = z - park.z,
        c = Math.cos(park.a),
        s = Math.sin(park.a)
      if (Math.abs(dx * c - dz * s) < 20 && Math.abs(dx * s + dz * c) < 16) return '白马公园'
    }
    const square = this.sites.wenfeng
    if (square) {
      const dx = x - square.x,
        dz = z - square.z,
        c = Math.cos(square.a),
        s = Math.sin(square.a)
      if (Math.abs(dx * c - dz * s) < 27 && Math.abs(dx * s + dz * c) < 26) return '文峰广场'
    }
    const corner = this.sites.corner
    if (corner && Math.hypot(x - corner.x, z - corner.z) < 13) return '百货大楼'
    if (postHeight(this.sites.post, x, z) !== undefined) return '邮政钟楼 · 形制待核'
    if (terraceHeight(this.sites.wenchang, x, z) !== undefined) return '文昌阁'
    if (heritageHeight(this.sites.heritage, x, z) !== undefined) return '方文彬故居'
    let loc: Stop | undefined,
      nearest = 21
    for (let i = 1; i < this.stops.length; i++) {
      const q = this.stops[i],
        d = Math.hypot(q.x - x, q.z - z)
      if (d < nearest && d < (i === 2 ? 5 : i === 1 ? 8 : 21)) {
        nearest = d
        loc = q
      }
    }
    if (loc) return loc.name
    const n = this.nearest(x, z)
    if (n?.seg.r.n) return n.seg.r.n
    if (this.data.edition === 'illustration') {
      if (z < -550) return x > 2000 ? '站前片区' : '紫港街道'
      if (x < -1550) return '金川街道'
      if (z > 1020) return '城南'
      if (x > -945 && x < -260 && z > -192 && z < 130) return '北门街巷'
      return '天马街道'
    }
    if (z < -570) return x < -1700 ? '金川街道' : x > 2100 ? '站前片区' : '紫港街道'
    if (x < -1700) return '金川街道'
    if (z > 1030) return '城南'
    if (x < -680 && x > -1140 && z < 40) return '北门街巷'
    return '天马街道'
  }
}
export let net: Network | undefined
export function prepareNetwork() {
  const input = document.getElementById('urban-data')
  if (!input) return
  if (new URLSearchParams(location.search).has('classic')) {
    input.remove()
    return
  }
  const data = JSON.parse(input.textContent!) as CityData
  input.remove()
  net = new Network(data)
  return net
}
