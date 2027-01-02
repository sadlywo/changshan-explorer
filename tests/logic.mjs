import { approachLimit, signalColor, signalFor, flag } from '../src/city/intersection.ts'
import { destinations } from '../src/city/destinations.ts'
import { terraceRise, stride, landing, stairFoot, stairHead, riser } from '../src/city/hillProfile.ts'
import { heritageAt, heritageHeight } from '../src/city/heritageFloor.ts'
import { merchantAt, guestRoom } from '../src/city/dechuanFloor.ts'
import { chengAt } from '../src/city/chengFloor.ts'
import { sedanAt, houses, hallLevel, atrium } from '../src/city/sedanFloor.ts'
import { dajieBlock } from '../src/city/dajie.ts'
import { Network, local } from '../src/city/network.ts'
import district from '../src/city/illustration.json' with { type: 'json' }
import tower from '../data/overrides/clock-tower.json' with { type: 'json' }
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buyFruit,
  buyMeal,
  kitchen,
  mealNames,
  choices,
  decode,
  deliver,
  fresh,
  load,
  open,
  price,
  save,
  slot,
  validate,
  wait,
} from '../src/save/game.ts'
import {
  bounds,
  crossings,
  groundHeight,
  inBounds,
  park,
  roadDistance,
  rows,
  shops,
  timeSeat,
} from '../src/world/layout.ts'

const order = (s, kind, choice = 0, qty = 1) => ({ kind, choice, qty, ticket: s.served })
const roundTrip = (s) => decode(JSON.stringify(s))

function rejected(s, request, reason) {
  const before = structuredClone(s)
  assert.match(validate(s, request), reason)
  assert.match(deliver(s, request), reason)
  assert.deepEqual(s, before, '拒单不能改变背包、库存、余额或流水号')
}

test('两摊各自准点开门、收摊，清晨有共同营业时段', () => {
  for (const [hour, bun, pie] of [
    [4.99, false, false],
    [5, true, false],
    [6.99, true, false],
    [7, true, true],
    [11.99, true, true],
    [12, false, true],
    [20.99, false, true],
    [21, false, false],
  ]) {
    assert.equal(open('bun', hour), bun)
    assert.equal(open('pie', hour), pie)
  }
  const s = fresh()
  assert.ok(open('bun', s.hour) && open('pie', s.hour))
})

test('点单后取消或刷新，未交付的货品不扣款', () => {
  const s = fresh()
  const request = order(s, 'bun', 0, 2)
  assert.equal(validate(s, request), '')
  assert.equal(validate(s, request), '')
  assert.deepEqual(s, fresh())
  assert.deepEqual(roundTrip(s), fresh())
})

test('两只辣包子与一份不辣夹饼逐笔扣款，重发和读档重发均无效', () => {
  const s = fresh()
  assert.equal(price('bun', 2), 4)
  assert.equal(price('pie', 1), 6)
  const buns = order(s, 'bun', 0, 2)
  const simultaneous = order(s, 'pie')
  assert.equal(deliver(s, buns), '')
  assert.equal(s.money, 32)
  assert.deepEqual(s.stock, { bun: 17, pie: 8 })
  rejected(s, buns, /失效/)
  rejected(s, simultaneous, /失效/)
  const pie = order(s, 'pie')
  assert.equal(deliver(s, pie), '')
  assert.equal(s.money, 26)
  assert.equal(s.served, 2)
  assert.deepEqual(s.stock, { bun: 17, pie: 7 })
  assert.deepEqual(s.bag, [
    { name: '辣包子', count: 2 },
    { name: '不辣夹饼', count: 1 },
  ])
  const restored = roundTrip(s)
  assert.deepEqual(restored, s)
  rejected(restored, pie, /失效/)
})

test('不同口味分列，重复购买同一口味会合并', () => {
  const s = fresh()
  for (const kind of ['bun', 'pie']) {
    for (const i of choices[kind].keys()) assert.equal(deliver(s, order(s, kind, i)), '')
  }
  assert.equal(deliver(s, order(s, 'bun', 1, 5)), '')
  assert.deepEqual(s.bag, [
    { name: '辣包子', count: 1 },
    { name: '鲜肉包', count: 6 },
    { name: '不辣夹饼', count: 1 },
    { name: '微辣夹饼', count: 1 },
    { name: '加辣夹饼', count: 1 },
  ])
  assert.equal(s.money, 4)
  assert.deepEqual(roundTrip(s), s)
})

test('数量、口味或流水号非法时不能成交', () => {
  const s = fresh()
  for (const qty of [0, -1, 1.5, 6, NaN, Infinity, '2']) {
    rejected(s, order(s, 'bun', 0, qty), /失效/)
  }
  for (const choice of [-1, 0.5, 2, NaN]) rejected(s, order(s, 'bun', choice), /失效/)
  rejected(s, order(s, 'pie', 1, 2), /失效/)
  rejected(s, { ...order(s, 'pie'), ticket: 1 }, /失效/)
})

test('非法摊位和字符串选项不会抛错或被误当成商品', () => {
  const s = fresh()
  rejected(s, null, /失效/)
  rejected(s, order(s, 'unknown'), /失效/)
  rejected(s, order(s, 'bun', 'toString'), /失效/)
  rejected(s, order(s, 'pie', 'length'), /失效/)
  rejected(s, order(s, 'pie', '0'), /失效/)
})

test('余量不足、售罄、余额不足及恰好付清', () => {
  const s = fresh()
  s.stock.bun = 2
  s.money = 10
  rejected(s, order(s, 'bun', 1, 3), /余量/)
  assert.equal(deliver(s, order(s, 'bun', 1, 2)), '')
  rejected(s, order(s, 'bun'), /余量/)
  assert.equal(deliver(s, order(s, 'pie', 2)), '')
  assert.equal(s.money, 0)
  rejected(s, order(s, 'pie'), /零钱/)
  assert.deepEqual(roundTrip(s), s)
})

test('十字路口按进口方向控制，黄灯后全红，两向不会同时放行', () => {
  const road = { n: '白马路' }
  flag(road, 10, 8, 1, 0, { axis: 0, line: 9.2 })
  assert.equal(signalFor(road, 10.00001, 8, 1, 0)?.line, 9.2)
  assert.equal(signalFor(road, 10, 8, -1, 0), undefined)
  for (let i = 0; i < 1800; i++) {
    const time = i / 60
    assert.ok(signalColor(time, 0) === 0 || signalColor(time, 1) === 0)
  }
  assert.deepEqual(
    [10, 11, 13, 14, 15, 27, 29, 30].map((t) => [signalColor(t, 0), signalColor(t, 1)]),
    [
      [2, 0],
      [1, 0],
      [0, 0],
      [0, 0],
      [0, 2],
      [0, 1],
      [0, 0],
      [2, 0],
    ],
  )
})
test('车流减速等灯，越过停车线的行人继续走', () => {
  for (const speed of [3.6, 7.6]) {
    let gap = 15,
      v = speed
    for (let i = 0; i < 600; i++) {
      const target = Math.min(speed, approachLimit(gap, v, 0, false))
      v += Math.max(-6.47 / 60, Math.min(2.12 / 60, target - v))
      gap -= v / 60
    }
    assert.ok(gap > -0.05 && gap < 0.02 && v < 0.01)
    assert.equal(approachLimit(gap, v, 2, false), Infinity)
  }
  assert.equal(approachLimit(-1, 1.23, 0, true), Infinity)
})
test('白马公园从园门到长椅均显示公园名，离开后回到街道', () => {
  const n = new Network(district)
  const { x, z, a } = n.sites.park
  for (const [u, v] of [
    [0, 15.2],
    [0, 5.2],
    [5, -6],
    [-5, -6],
    [0, -13],
    [18, 2],
  ]) {
    const p = local(x, z, a, u, v)
    assert.equal(n.title(p.x, p.z), '白马公园')
  }
  assert.equal(n.title(-65, 0), '白马路')
})
test('早期存档默认为晴天，天气跟随进度保存', () => {
  const original = fresh()
  delete original.rain
  assert.equal(decode(JSON.stringify(original)).rain, false)
  original.rain = true
  assert.deepEqual(roundTrip(original), original)
})
test('出餐时重查营业状态、余额和库存', () => {
  const s = fresh()
  const request = order(s, 'pie')
  assert.equal(validate(s, request), '')
  s.hour = 21
  rejected(s, request, /收摊/)
  s.hour = 20
  s.money = 5
  rejected(s, request, /零钱/)
  s.money = 6
  s.stock.pie = 0
  rejected(s, request, /余量/)
})

test('同日傍晚不补货，次日清晨才补货，背包和余额保留', () => {
  const s = fresh()
  const request = order(s, 'bun')
  assert.equal(deliver(s, request), '')
  wait(s)
  assert.equal(s.day, 1)
  assert.equal(s.hour, 18.4)
  assert.equal(s.stock.bun, 18)
  rejected(s, order(s, 'bun'), /收摊/)
  assert.equal(deliver(s, order(s, 'pie')), '')
  const before = roundTrip(s)
  wait(s)
  assert.equal(s.day, 2)
  assert.equal(s.hour, fresh().hour)
  assert.deepEqual(s.stock, fresh().stock)
  assert.deepEqual(s.bag, before.bag)
  assert.equal(s.money, before.money)
  assert.equal(s.served, before.served)
  rejected(s, request, /失效/)
})

test('旧档补齐缺省设置，保留载具、背包、交易流水与位置', () => {
  const s = fresh()
  s.mode = 'bike'
  s.bike.x = 13
  s.person.z = -9
  s.car.a = 1.2
  assert.equal(deliver(s, order(s, 'pie')), '')
  const old = { ...s, version: 1 }
  delete old.keys
  delete old.smooth
  delete old.volume
  assert.deepEqual(roundTrip(old), s)
})

test('空档、损坏文本、越界、未知物品和非法数值恢复为新档', () => {
  for (const raw of [null, '', '{', 'null', '[]', '{"version":2}']) {
    assert.deepEqual(decode(raw), fresh())
  }
  const s = fresh()
  s.money = 13
  for (const bad of [
    { version: 3 },
    { mode: 'flight' },
    { person: null },
    { car: { ...s.car, a: '0' } },
    { person: { ...s.person, x: bounds.x + 1 } },
    { bike: { ...s.bike, z: bounds.north - 1 } },
    { bag: [{ name: '辣包子', count: 0 }] },
    { bag: [{ name: '未定义', count: 1 }] },
    { stock: { bun: -1, pie: 1 } },
    { hour: 4 },
    { hour: 22 },
    { money: -1 },
    { served: 1.5 },
  ])
    assert.deepEqual(roundTrip({ ...s, ...bad }), fresh())
})

test('坏档校验与地图四边界一致，边界内侧仍能读档', () => {
  for (const [x, z] of [
    [bounds.x, 0],
    [-bounds.x, 0],
    [0, bounds.north],
    [0, bounds.south],
  ]) {
    for (const key of ['person', 'bike', 'car']) {
      const s = fresh()
      s.money = 11
      s[key] = { x, z, a: 0 }
      assert.equal(inBounds(x, z), false)
      assert.deepEqual(roundTrip(s), fresh())
      s[key] = { x: x * 0.98, z: z * 0.98, a: 0 }
      assert.equal(inBounds(s[key].x, s[key].z), true)
      assert.deepEqual(roundTrip(s), s)
    }
  }
})

test('拒绝损坏的日期、音量、画质和键位，允许合法极值', () => {
  const s = { ...fresh(), money: 11 }
  for (const bad of [
    { day: 0 },
    { day: -3 },
    { day: 1.5 },
    { volume: 5 },
    { volume: -0.1 },
    { volume: '0.3' },
    { quality: 3 },
    { quality: 'other' },
    { smooth: 0 },
    { mute: 'false' },
    { keys: 'k' },
    { keys: [] },
    { keys: { KeyW: 1 } },
    { keys: { KeyW: '' } },
    { keys: { 'bad key': 'KeyW' } },
  ])
    assert.deepEqual(roundTrip({ ...s, ...bad }), fresh())
  for (const volume of [0, 1]) {
    const good = { ...s, volume, quality: 'low', keys: { KeyW: 'ArrowUp' } }
    assert.deepEqual(roundTrip(good), good)
  }
})

test('本机读写保留行车状态和设置，存储不可用时不崩溃', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
    },
  })
  const s = fresh()
  s.mode = 'car'
  s.car.x = 71
  s.volume = 0.2
  s.mute = true
  s.keys = { KeyW: 'ArrowUp' }
  assert.equal(save(s), true)
  assert.deepEqual(JSON.parse(data.get(slot)), s)
  assert.deepEqual(load(), s)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('未开放本机存储')
    },
  })
  assert.equal(save(s), false)
  assert.deepEqual(load(), fresh())
})

test('购物点、座椅与公园在人行面，车辆初始位置在路面，均处于边界内', () => {
  const s = fresh()
  for (const { x, z } of [shops.bun, shops.pie, timeSeat, park, s.person]) {
    assert.ok(inBounds(x, z))
    assert.equal(groundHeight(x, z), 0.12)
  }
  for (const { x, z } of [s.bike, s.car]) {
    assert.ok(inBounds(x, z))
    assert.equal(groundHeight(x, z), 0)
  }
  for (const [x, z] of [
    [bounds.x, 0],
    [-bounds.x, 0],
    [0, bounds.north],
    [0, bounds.south],
  ]) {
    assert.equal(inBounds(x, z), false)
  }
})

test('路口共用路面，路缘高度左右连续', () => {
  for (const x of crossings)
    for (const z of rows) {
      assert.equal(roadDistance(x, z), 0)
      assert.equal(groundHeight(x, z), 0)
      for (const sign of [-1, 1]) {
        assert.equal(groundHeight(x + sign * 5, z + 10), 0)
        assert.ok(Math.abs(groundHeight(x + sign * 5.1, z + 10) - 0.06) < 1e-9)
        assert.equal(groundHeight(x + sign * 5.3, z + 10), 0.12)
      }
    }
})

test('演示街区的独立地标、门面和步行落点', () => {
  const net = new Network(district)
  assert.equal(net.fronts.size, 18)
  assert.equal(new Set(net.fronts.values()).size, 9)
  assert.equal(tower.world_position_m, null)
  assert.equal(net.stops.length, 46)
  for (const [i, name] of [
    [6, '文峰广场'],
    [19, '红旗街'],
    [20, '邮政钟楼'],
    [21, '百货大楼'],
    [34, '大街花轿行'],
    [35, '白马路艾扉酒店'],
  ]) {
    const q = net.stops[i]
    assert.equal(q.name, name)
    assert.equal(net.title(q.x, q.z), name)
    assert.ok(net.inside(q.x, q.z))
    assert.ok(!net.drive(q.x, q.z))
  }
  const p = net.sites.wenfeng
  for (const v of [-9.5, 4.82, 22]) {
    const target = local(p.x, p.z, p.a, 0, v)
    assert.equal(net.title(target.x, target.z), '文峰广场')
  }
})

test('精修地标可从街面抵达，明信片点位显示建筑名', () => {
  const net = new Network(district)
  assert.equal(net.extraStops.size, 27)
  assert.equal(new Set(net.stops.map((s) => s.name)).size, net.stops.length)
  for (const {
    key,
    name,
    stamp: [u, v],
  } of destinations) {
    const start = net.stops[net.extraStops.get(key)]
    assert.equal(start.name, name)
    assert.ok(net.inside(start.x, start.z), name)
    assert.equal(net.title(start.x, start.z), name)
    const p = net.sites[key],
      q = local(p.x, p.z, p.a, u, v)
    assert.equal(net.title(q.x, q.z), name)
  }
})

test('两路石阶有相同的上升距离，中间休息平台保持平整', () => {
  const net = new Network(district),
    p = net.sites.pagoda
  for (const u of [-4.46, 4.46]) {
    const at = (v) => {
      const q = local(p.x, p.z, p.a, u, v)
      return net.y(q.x, q.z)
    }
    const foot = at(stairFoot)
    for (let i = 0; i <= 32; i++) {
      const start = stairFoot - stride * i - (i > 16 ? landing : 0)
      assert.ok(Math.abs(at(start) - foot - riser * i) < 1e-6)
      if (i === 16) assert.ok(Math.abs(at(start) - at(start - landing)) < 1e-6)
    }
    assert.ok(Math.abs(at(stairHead) - foot - terraceRise) < 1e-6)
    assert.equal(at(0), at(stairHead - 1))
  }
})

test('邮政营业厅的三个踏步与门前广场连续衔接', () => {
  const net = new Network(district)
  const { x, z, a } = net.sites.post
  const at = (v) => {
    const q = local(x, z, a, 3.9, v)
    return net.y(q.x, q.z)
  }
  assert.deepEqual(
    [12.1, 11.9, 11.5, 11.1].map((z) => Math.round(at(z) * 1000)),
    [126, 150, 300, 450],
  )
})

test('大街逐段楼层、屋面和花店只作用于示意城区，不覆盖独立店铺', () => {
  const before = JSON.stringify(district.buildings)
  const net = new Network(district)
  assert.equal(net.dajie.size, 12)
  assert.equal(net.fronts.size, 18)
  assert.equal(net.shopRooms.size, 19)
  assert.deepEqual(
    [...net.dajie.values()].map((p) => p.floors),
    [2, 6, 2, 6, 3, 4, 5, 6, 4, 5, 4, 6],
  )
  for (const [lot, p] of net.dajie) {
    assert.equal(lot[6], p.roof === 'pitched' ? 'house' : 'shop')
    assert.equal(net.fronts.has(lot), false)
  }
  const [[x, z]] = [...net.shopRooms].find(([, id]) => id === -29)
  assert.equal(net.recordAt(x, z)?.name, '小满花店')
  assert.equal(net.indoors(x, z), true)
  assert.equal(net.y(x, z), 0.12)
  assert.equal(JSON.stringify(district.buildings), before)
  const localData = { ...district, edition: 'local' }
  const local = dajieBlock(localData)
  assert.equal(local.data, localData)
  assert.equal(local.profiles.size, 0)
  assert.ok(!local.data.places.some(([id]) => id === 'sedan'))
  assert.equal(net.data.places.filter(([id]) => id === 'sedan').length, 1)
  assert.equal(new Network(net.data).data.places.filter(([id]) => id === 'sedan').length, 1)
  const { x: x0, z: z0 } = net.sites.sedan
  assert.equal(net.title(x0 - 7.83, z0 + 22.6), '大街花轿行')
})

test('花轿行两翼、两侧民居与天井按地块朝向区分室内和室外', () => {
  for (const a of [0, Math.PI / 2, -1.209, 2.992]) {
    const p = { x: 28, z: -34, a }
    const at = (u, v) => {
      const { x, z } = local(p.x, p.z, a, u, v)
      return sedanAt(p, x, z)
    }
    for (const house of houses) {
      const q = at(house.center, house.front - 1.41)
      assert.equal(q.record.name, house.record.name)
      assert.equal(q.covered, true)
      assert.equal(q.y, hallLevel)
    }
    assert.equal(at(0, 3.28).covered, false)
    assert.equal(at(-1.946, 3.28).covered, true)
    assert.equal(at(...atrium).covered, false)
    assert.equal(at(12.66, -0.58).covered, true)
    assert.equal(at(-7.83, 10.42), undefined)
    assert.equal(at(0, -6.99), undefined)
    assert.equal(sedanAt(undefined, 0, 0), undefined)
  }
})

test('老宅转向后仍能识别两侧房间、天井、门槛和商客房', () => {
  for (const a of [0, Math.PI / 2, -1.21, 2.94]) {
    const p = { x: -19, z: 203, a }
    const at = (check, u, v) => {
      const { x, z } = local(p.x, p.z, a, u, v)
      return check(p, x, z)
    }
    assert.equal(at(heritageAt, 7, 4.39).record.name, '方文彬故居 · 北厨')
    assert.equal(at(heritageAt, -8, 4.39).record.name, '方文彬故居 · 南侧门')
    assert.equal(at(heritageAt, -11, 4.39), undefined)
    assert.equal(at(heritageAt, 0, 4.39).covered, false)
    assert.equal(at(heritageAt, 0, -5.1).covered, false)
    assert.equal(at(heritageAt, 1.9, -8.4).covered, true)
    assert.ok(Math.abs(at(heritageHeight, 0, 10.44) - 0.575) < 1e-6)
    assert.ok(at(heritageHeight, -10.7, 4.39) < 0.124)
    assert.equal(at(merchantAt, 4.8, 0.15).record, guestRoom)
    assert.equal(at(merchantAt, -4.8, 0.15).record.name, '德川行 · 货仓')
    assert.equal(at(merchantAt, 0, 0.15).record, undefined)
    assert.equal(at(merchantAt, 0, -6.2), undefined)
    assert.equal(at(merchantAt, 0, -9.5).record.name, '德川行 · 货栈柜台')
    assert.equal(at(chengAt, 0, 7).record, undefined)
    assert.equal(at(chengAt, 0, -7).covered, false)
    assert.equal(at(chengAt, 3.2, -7).covered, true)
    assert.equal(at(chengAt, 0, -12).record.name, '程氏民居 · 正厅')
  }
})

test('胡柚过秤与早餐共用余额，拒绝重复付款，旧档和新档都能读取', () => {
  const s = fresh()
  assert.deepEqual(decode(JSON.stringify(s)).bag, [])
  for (const n of [-2, 0, 1.5, 6, NaN]) assert.ok(buyFruit(s, n, 0))
  assert.equal(buyFruit(s, 2, 0), '')
  assert.ok(buyFruit(s, 2, 0))
  assert.equal(buyFruit(s, 1, 1), '')
  assert.equal(s.money, 27)
  assert.deepEqual(decode(JSON.stringify(s)).bag, [{ name: '常山胡柚', count: 3 }])
  s.money = 2
  assert.equal(buyFruit(s, 1, 2), '零钱不足')
  assert.equal(s.money, 2)
  assert.equal(s.bag[0].count, 3)
})

test('白马路街面替换不改变其他建筑的贴图种子，旅店楼梯逐级连通', () => {
  const before = dajieBlock(district).data,
    net = new Network(district)
  assert.equal(before.buildings.length - net.data.buildings.length, 21)
  for (const lot of net.dajie.keys()) assert.ok(net.data.buildings.includes(lot))
  net.data.buildings.forEach((lot, i) => assert.deepEqual(lot, before.buildings[net.facadeIds[i]]))
  assert.equal(new Network(net.data).data.places.filter(([id]) => id === 'aifei').length, 1)
  const { x, z, a } = net.sites.aifei
  for (let i = 0; i <= 24; i++) {
    const p = local(x, z, a, 1.8 - (6.96 * i) / 24, -3.32)
    assert.ok(net.indoors(p.x, p.z))
    assert.ok(Math.abs(net.y(p.x, p.z) - (0.188 + (4.36 * i) / 24)) < 0.0001)
  }
  for (const [u, part] of [
    [-12.08, '洗衣房'],
    [-9.5, '201 室'],
    [-3.6, '街角杂货'],
    [4.84, '大堂'],
    [18, '柚香茶礼'],
  ]) {
    const p = local(x, z, a, u, 3.1),
      street = local(x, z, a, u, 6.1)
    assert.ok(net.recordAt(p.x, p.z).name.endsWith(part))
    assert.ok(!net.indoors(street.x, street.z))
  }
})

test('小馆订单只收一次款，菜品可读档，非法菜号不扣钱', () => {
  assert.equal(new Set(mealNames).size, 20)
  const s = fresh()
  s.money = 300
  for (const key of Object.keys(kitchen))
    for (const [j, [name, cost]] of kitchen[key].entries()) {
      const { money, served } = s
      assert.equal(buyMeal(s, key, j, served), '')
      assert.equal(s.money, money - cost)
      assert.equal(s.bag.at(-1).name, name)
      const ok = structuredClone(s)
      for (const args of [
        [key, j, served],
        ['duoyuan', 0, s.served],
        ['__proto__', 0, s.served],
        [key, 2.4, s.served],
        [key, -1, s.served],
        [key, 77, s.served],
      ]) {
        assert.ok(buyMeal(s, ...args))
        assert.deepEqual(s, ok)
      }
    }
  assert.deepEqual(decode(JSON.stringify(s)).bag, s.bag)
  s.money = 1
  const old = structuredClone(s)
  assert.equal(buyMeal(s, 'yaoji', 0, s.served), '余额不足')
  assert.deepEqual(s, old)
})
test('六间店铺独立识别，朝向门内外可区分，重复初始化不增设出行点', () => {
  const net = new Network(district),
    again = new Network(net.data)
  assert.equal(again.eateries.length, 6)
  assert.equal(again.stops.length, net.stops.length)
  for (const { x, z, a, key } of net.eateries) {
    for (const [v, expected] of [
      [5.52, undefined],
      [5.166, key],
      [0, key],
      [-4.906, key],
      [-5.57, undefined],
    ]) {
      const q = local(x, z, a, 0, v)
      assert.equal(net.dinerAt(q.x, q.z)?.key, expected)
      if (expected) {
        assert.equal(net.indoors(q.x, q.z), true)
        assert.equal(net.y(q.x, q.z), 0.174)
      }
    }
  }
})

test('西门两头可走，雨棚和露天段分开判定，文峰东路平台连通客房', () => {
  const net = new Network(district)
  for (const id of ['ximen', 'longmen', 'eastBites', 'eastStay']) {
    const { x, z, a } = net.sites[id]
    const point = (u, v) => local(x, z, a, u, v)
    const related = new Network(net.data)
    assert.equal(related.data.places.filter(([k]) => k === id).length, 1)
    assert.equal(related.data.buildings.length, net.data.buildings.length)
    const { x: X, z: Z } = point(0, 6)
    assert.equal(net.diningKey(X, Z), undefined)
    if (id === 'eastStay') {
      let prev = 0.156
      for (let i = 0; i <= 960; i++) {
        const { x, z } = point(-4.15, 4.8 - i * 0.01)
        const y = net.y(x, z)
        assert.ok(y >= prev && y - prev < 0.008)
        assert.ok(net.indoors(x, z))
        prev = y
      }
      assert.equal(prev, 4.984)
      const { x, z } = point(0.13, -2.1)
      assert.ok(net.recordAt(x, z).name.includes('双床房'))
      assert.equal(net.diningKey(x, z), undefined)
    } else {
      const { x, z } = point(0, 3.45)
      assert.equal(net.diningKey(x, z), id)
      if (id === 'ximen') {
        assert.ok(net.indoors(x, z))
        const rear = point(0, -3),
          oven = point(-5.55, 2)
        assert.equal(net.indoors(rear.x, rear.z), false)
        assert.equal(net.diningKey(oven.x, oven.z), 'kiln')
      }
    }
  }
})

test('酒店纵向分层只通过临街门和电梯切换，商场茶室保持在二层', () => {
  const net = new Network(structuredClone(district))
  const { x, z, a } = net.sites.mall
  const at = (u, v) => local(x, z, a, u, v)
  const door = at(0, 11.22)
  const hall = at(6, -1.14)
  const top = at(13.462, 3.12)
  const height = (p) => net.y(p.x, p.z)
  assert.ok(Math.abs(height(hall) - 4.58) < 1e-5)
  net.hotel.sync(hall)
  assert.equal(net.hotel.level, 0)
  net.hotel.sync(door)
  assert.equal(net.hotel.level, 1)
  assert.equal(height(hall), 0.234)
  assert.match(net.recordAt(hall.x, hall.z).name, /大堂/)
  net.hotel.restore(top, 18)
  assert.ok(Math.abs(height(top) - 45.945) < 1e-5)
  assert.match(net.recordAt(top.x, top.z).name, /1806/)
  net.hotel.restore(at(16.27, 3.57), 18)
  assert.equal(net.hotel.level, 0, '不能从存档恢复到床垫里')
  net.hotel.restore(top, 18)
  net.hotel.sync(net.spawn.person)
  assert.equal(net.hotel.level, 0)
  assert.ok(Math.abs(height(hall) - 4.58) < 1e-5)
})

test('旧存档、越界楼层和载具不继承酒店高度', () => {
  const s = fresh()
  delete s.hotelLevel
  assert.equal(decode(JSON.stringify(s)).hotelLevel, 0)
  for (const value of ['18', 17, -1, 0.125]) {
    assert.equal(decode(JSON.stringify({ ...s, hotelLevel: value })).hotelLevel, 0)
  }
  assert.equal(decode(JSON.stringify({ ...s, hotelLevel: 18 })).hotelLevel, 18)
  assert.equal(decode(JSON.stringify({ ...s, mode: 'car', hotelLevel: 18 })).hotelLevel, 0)
})
