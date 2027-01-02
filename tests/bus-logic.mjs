import test from 'node:test'
import assert from 'node:assert/strict'
import district from '../src/city/illustration.json' with { type: 'json' }
import { Network } from '../src/city/network.ts'
import { flag, signalColor } from '../src/city/intersection.ts'
import { distance, lines, trace } from '../src/city/busRoute.ts'
import { arrival, closest, nextStop, service } from '../src/city/busService.ts'
import { queueClock, junctionLimits, roadGap, separation, touching } from '../src/city/busPriority.ts'

test('短距离挪车保留排队时间，驶离、提速和正常停站会清零', () => {
  const queue = queueClock(),
    bus = { travel: 0, speed: 0 },
    other = { travel: 5, speed: 1.1 }
  for (let k = 0; k < 120; k++) {
    bus.speed = k % 5 === 1 ? 0.297 : 0
    bus.travel += bus.speed * 0.05
    queue.tick(bus, 0.05)
    queue.tick(other, 0.05)
  }
  assert.ok(queue.get(bus) > 5.99)
  assert.equal(queue.get(other), 0)
  bus.travel += 2
  queue.tick(bus, 0.05)
  assert.equal(queue.get(bus), 0)
  queue.tick(bus, 0.05)
  assert.ok(queue.get(bus) > 0)
  bus.speed = 2
  queue.tick(bus, 0.05)
  assert.equal(queue.get(bus), 0)
  bus.speed = 0
  queue.tick(bus, 0.05)
  bus.stop = { id: 'post' }
  queue.tick(bus, 0.05)
  assert.equal(queue.get(bus), 0)
})

const names = {
  B1: ['白马公园', '红旗街', '北门老街', '邮政钟楼', '塔山公园', '白马路东'],
  B2: ['白马公园', '紫港体育馆', '东方广场', '常山站', '滨江路'],
  B3: ['白马公园', '北门老街', '西门大街', '晴记小馆', '文峰东路旅店'],
}
const dt = 1 / 60
const clear = () => true
const close = (a, b, tolerance, message) =>
  assert.ok(Math.abs(a - b) <= tolerance, message + ' (' + a + ' vs ' + b + ')')

// The renderer flags signal poles before the directed road graph is cached.
// Register two approaches on the public map without importing DOM/Three code.
// A fresh copy of the roads keeps the WeakMap cache private to this fixture.
function fixture() {
  const data = structuredClone(district)
  const net = new Network(data)
  for (const road of data.roads) {
    if (road.n === '白马路') for (const dx of [-1, 1]) flag(road, 0, 0, dx, 0, { axis: 0, line: 10 })
    if (road.n === '大桥路') flag(road, 0, -165, 0, -1, { axis: 1, line: 10 })
  }
  return { net, sim: service(net, clear) }
}

test('交叉路口同时到达时只有一辆公交先行，车尾离开后放行另一辆', () => {
  const straight = (a) => ({
    length: 200,
    wrap: (m) => (m + 200) % 200,
    pose: (m) => ({ x: (m - 100) * Math.cos(a), z: -(m - 100) * Math.sin(a), a }),
  })
  const routes = [straight(0), straight(Math.PI / 2)]
  const buses = routes.map((route, index) => ({ route, index, m: 72, remain: 0, speed: 8 }))
  const poll = junctionLimits(routes, buses)
  const [first, second] = poll()
  assert.equal(first, Infinity)
  assert.ok(second > 0 && second < 24)
  buses[0].m = 104
  buses[1].m += second
  assert.equal(poll()[1], 0)
  buses[0].m = 112
  assert.equal(poll()[1], Infinity)
  // A perpendicular sedan occupies the near lane with its bonnet.
  // The same car parallel to the lane has enough clearance to pass.
  const coach = { ...buses[1], route: routes[0], x: -10, z: 0, m: 90 }
  const sedan = { x: 0, z: 2.7, half: 1.95, width: 0.895, a: Math.PI / 2 }
  assert.ok(roadGap(coach, [sedan]) < 6)
  assert.equal(roadGap(coach, [{ ...sedan, a: 0 }]), Infinity)
})

test('已进入安全余量的车辆可向外让行，转向时车角仍需避让', () => {
  const bus = { x: 0, z: 0, a: 0 }
  const car = { x: 0, z: 2.15, half: 1.95, width: 0.895, a: 0 }
  assert.ok(touching(bus, car))
  assert.ok(separation(bus, car) > 0)
  assert.ok(separation(bus, { ...car, z: 2.18 }) > separation(bus, car))
  assert.ok(separation(bus, { ...car, a: 0.15 }) < 0)
  assert.equal(touching(bus, { ...car, z: 2.35 }), false)
})

test('三条线路共有 16 个独立站台，车身靠右侧路缘，站牌和前门同侧', () => {
  const { net, sim } = fixture()
  const specs = lines(net)
  assert.deepEqual(
    sim.routes.map((r) => r.no),
    ['B1', 'B2', 'B3'],
  )
  assert.equal(sim.routes.flatMap((r) => r.stops).length, 16)
  for (const spec of specs) {
    const route = sim.routes.find((r) => r.no === spec.no)
    assert.deepEqual(
      spec.legs.map((l) => l.name),
      names[route.no],
    )
    assert.deepEqual(
      route.stops.map((s) => s.name),
      names[route.no],
    )
    assert.equal(route.knots.filter((k) => k.stop).length, route.stops.length)
    assert.equal(route.knots[0].at, 0)
    for (let i = 1; i < route.knots.length; i++) assert.ok(route.knots[i].at > route.knots[i - 1].at)
    close(distance(route.pose(0), route.pose(route.length)), 0, 1e-7, '首尾连续')
    close(distance(route.pose(-1), route.pose(route.length - 1)), 0, 1e-7, '反向采样连续')
    for (const [i, stop] of route.stops.entries()) {
      const p = stop.pos,
        bus = route.pose(stop.at)
      assert.equal(sim.platform(p)?.stop, stop)
      assert.equal(sim.platform(p)?.route, route)
      assert.equal(closest(route, p), stop)
      assert.ok(net.inside(p.x, p.z) && !net.wet(p.x, p.z), stop.name + ' 应在可行走地面')
      const dx = p.x - bus.x,
        dz = p.z - bus.z
      const forward = dx * Math.cos(bus.a) - dz * Math.sin(bus.a),
        right = dx * Math.sin(bus.a) + dz * Math.cos(bus.a)
      assert.ok(forward > 2 && forward < 3.2 && right > 1.9 && right < 4, stop.name + ' 前门应靠站台')
      if (stop.id !== 'station') {
        const e = spec.legs[i].e
        const side = (point) => (point.z - e.z) * e.dx - (point.x - e.x) * e.dz
        close(side(bus), e.road.w - 1.46, 1e-5, stop.name + ' 靠边停车')
        assert.ok(side(p) > e.road.w, stop.name + ' 站台应在车道外')
      }
    }
  }
  for (const stop of sim.routes[0].stops.filter((s) =>
    ['post', 'oldtown', 'pie', 'tashanGate'].includes(s.id),
  )) {
    const facade = net.sites[stop.id]
    const lateral =
      (stop.pos.x - facade.x) * Math.cos(facade.a) - (stop.pos.z - facade.z) * Math.sin(facade.a)
    assert.ok(Math.abs(lateral) > 10, stop.name + ' 站牌与门前互动不能重叠')
  }
  const [a, b] = sim.routes.map((r) => r.stops[0])
  assert.ok(distance(a.pos, b.pos) > 9.4, '白马公园两侧候车范围不应重叠')
  for (const st of sim.routes[2].stops) {
    const p = net.sites[st.id]
    if (st.id === 'park' || st.id === 'beimen') {
      for (const r of sim.routes.slice(0, 2)) {
        const other = r.stops.find((s) => s.id === st.id)
        if (other) {
          const gap = distance(st.pos, other.pos)
          assert.ok(gap > 9.4 && gap < 50, st.name + ' 换乘距离 ' + gap)
        }
      }
    } else {
      const forward = (st.pos.x - p.x) * Math.sin(p.a) + (st.pos.z - p.z) * Math.cos(p.a)
      assert.ok(forward > 7 && distance(st.pos, p) < 22, st.name + ' 应靠店门这一侧设站')
    }
  }
  assert.equal(sim.platform({ x: 0, z: 0, a: 0 }), undefined)
})

test('站台原位有障碍时，重新沿路搜索，前门与候车点一起挪动', () => {
  const { net } = fixture()
  const spec = lines(net)[0],
    original = trace(net, spec)
  const first = original.stops[0]
  const allowed = (x, z, r) => distance({ x, z }, first.pos) > r + 2
  const shifted = trace(net, spec, allowed)
  const moved = shifted.stops[0]
  assert.ok(allowed(moved.pos.x, moved.pos.z, 0.69))
  close(
    distance(first.pos, moved.pos),
    distance(original.pose(first.at), shifted.pose(moved.at)),
    1e-6,
    '整站平移',
  )
  assert.deepEqual(
    shifted.stops.slice(1).map((s) => s.pos),
    original.stops.slice(1).map((s) => s.pos),
  )
})

test('站牌预报使用即将抵达的班车，16 站首次到站误差小于一秒，预报不会改动车辆', () => {
  const { sim } = fixture()
  const before = sim.fleet.map((b) => ({ ...b }))
  const pending = new Map()
  for (const r of sim.routes)
    for (const stop of r.stops) {
      const bus = sim.approaching(r, stop)
      assert.equal(bus.route, r)
      const eta = arrival(bus, stop, 0)
      assert.ok(Number.isFinite(eta) && eta > 0, stop.name + ' 预报缺失')
      pending.set(stop, { bus, eta })
    }
  assert.deepEqual(sim.fleet, before)
  for (let frame = 0; pending.size && frame < 240 / dt; frame++) {
    sim.tick(frame * dt, dt)
    for (const b of sim.fleet) {
      const prediction = pending.get(b.stop)
      if (!prediction) continue
      const t = (frame + 1) * dt
      assert.equal(prediction.bus, b, b.stop.name + ' 首辆车')
      assert.equal(sim.approaching(b.route, b.stop), b)
      close(t, prediction.eta, 1, b.stop.name + ' 预计到站时间')
      assert.equal(arrival(b, b.stop, t), 0)
      pending.delete(b.stop)
    }
  }
  assert.equal(pending.size, 0)
})

test('各跑完一圈并再次停靠白马公园，每站停 12 秒，B2 往返均走常山大桥', () => {
  const { net, sim } = fixture()
  const journeys = sim.routes.map((route) => ({
    bus: sim.fleet.find((b) => b.route === route),
    visits: [],
    crossings: [],
    wet: false,
  }))
  for (let frame = 0; frame < 1800 / dt; frame++) {
    sim.tick(frame * dt, dt)
    for (const trip of journeys) {
      const { bus, visits, crossings } = trip,
        { route, stop } = bus
      if (visits.length > route.stops.length) continue
      if (stop) {
        if (visits.at(-1)?.stop !== stop) {
          const index = visits.length % route.stops.length
          assert.equal(stop, route.stops[index])
          assert.equal(bus.remain, 12)
          assert.equal(nextStop(bus), route.stops[(index + 1) % route.stops.length])
          visits.push({ stop, frame, travel: bus.travel })
        }
        assert.equal(bus.speed, 0)
        assert.equal(bus.m, stop.at)
        assert.ok(bus.brake)
        assert.equal(bus.travel, visits.at(-1).travel)
      } else if (visits.length && visits.at(-1).departure === undefined) {
        const prev = visits.at(-1)
        prev.departure = frame
        close((frame - prev.frame) * dt, 12, dt + 1e-6, prev.stop.name + ' 关门时间')
        assert.equal(nextStop(bus), route.stops[visits.length % route.stops.length])
      }
      // Sample the real coach, including turns and wraparound, twice a second.
      if (frame % 30) continue
      const wet = net.wet(bus.x, bus.z)
      if (wet) {
        const road = net.nearest(bus.x, bus.z).seg.r
        assert.ok(road.b && road.n === '常山大桥', '过水段须位于常山大桥桥面')
        if (!trip.wet)
          crossings.push({ from: visits.at(-1).stop.id, direction: Math.sign(-Math.sin(bus.a)) })
      }
      trip.wet = wet
    }
    if (journeys.every((j) => j.visits.length > j.bus.route.stops.length)) break
  }
  for (const { bus, visits, crossings } of journeys) {
    const r = bus.route
    assert.deepEqual(
      visits.map((v) => v.stop.name),
      [...names[r.no], '白马公园'],
    )
    close(visits.at(-1).travel - visits[0].travel, r.length, 1e-4, r.no + ' 完整行程')
    assert.deepEqual(
      crossings,
      r.no !== 'B2'
        ? []
        : [
            { from: 'park', direction: -1 },
            { from: 'station', direction: 1 },
          ],
    )
  }
})

test('东西向、南北向在红灯前刹停，等到绿灯才越过停止线', () => {
  for (const axis of [0, 1]) {
    const { sim } = fixture()
    const route = sim.routes.find((r) => r.no === 'B2'),
      bus = sim.fleet.find((b) => b.route === route)
    const node = route.knots.find((k) => k.axis === axis)
    assert.ok(node, '导入信号灯方向 ' + axis)
    const m = node.at - 25,
      t0 = 13 + axis * 15
    Object.assign(bus, route.pose(m), { m, speed: 7, next: route.knots.findIndex((k) => k.at > m) })
    for (let frame = 0; frame < 17 / dt; frame++) {
      const t = t0 + frame * dt
      assert.equal(signalColor(t, axis), 0)
      sim.tick(t, dt)
      assert.ok(bus.m < node.at)
      if (frame > 8 / dt) {
        close(bus.m, node.at, 0.2, '红灯停车位置')
        assert.ok(bus.speed < 0.001 && bus.brake)
      }
    }
    assert.equal(signalColor(t0 + 17, axis), 2)
    for (let frame = 0; frame < 2 / dt; frame++) sim.tick(t0 + 17 + frame * dt, dt)
    assert.ok(bus.m > node.at && bus.speed > 1)
  }
})

test('行人挡道时刹停，后车保持车距，侧方行人和车后障碍不妨碍重新起步', () => {
  const { sim } = fixture()
  const coach = sim.fleet[0]
  const following = sim.fleet.filter((b) => b.route === coach.route).at(-1)
  // B3 now shares this stretch and can get in between the two B1 coaches.
  // Start close behind the leader to exercise the direct following limit.
  const m = coach.route.wrap(coach.m - 52)
  Object.assign(following, coach.route.pose(m), {
    m,
    next: coach.route.knots.findIndex((k) => k.at > m),
  })
  const person = { ...coach.route.pose(coach.m + 18), r: 0.34 }
  const gap = () => coach.route.wrap(coach.m - following.m)
  for (let frame = 0; frame < 120 / dt; frame++) {
    sim.tick(frame * dt, dt, [person])
    assert.ok(distance(coach, person) >= 4.26 + person.r - 1e-5)
    assert.ok(gap() >= 10.3 - 1e-5)
  }
  close(distance(coach, person), 4.26 + person.r, 0.08, '行人前安全距离')
  close(gap(), 10.3, 0.08, '前后车距')
  assert.ok([coach, following].every((b) => b.brake && b.speed < 0.001))
  const offLane = {
    x: person.x + Math.sin(coach.a) * 2.83,
    z: person.z + Math.cos(coach.a) * 2.83,
    r: person.r,
  }
  const behind = { ...following.route.pose(following.m - 7), r: 1.6 }
  for (let frame = 0; frame < 3 / dt; frame++) sim.tick(120 + frame * dt, dt, [offLane, behind])
  assert.ok([coach, following].every((b) => b.speed > 1))
  assert.ok(gap() >= 10.3 - 1e-5)
})
