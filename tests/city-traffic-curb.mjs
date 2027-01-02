import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'
import district from '../src/city/illustration.json' with { type: 'json' }

// Deterministic short runs with the same collision envelopes, headways and
// passenger-side parked vehicles as the game. No rendering clock required.
const dir = 'output/playwright/' + (process.env.RUN || 'traffic-curb') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
const cases = [
  { name: '龙川路左转', coach: 14, m: 5052.58, lead: 109, seed: 124925 },
  // The first car used to steer back into the leading bus. In the second
  // queue the turning car blocked a follower alongside the same coach.
  ...[124841, 124909].map((seed, i) => ({
    name: i ? '东站路右转排队' : '东站路车头交错',
    coach: 13,
    m: 5051.829191643819,
    lead: 109,
    seed,
    turnCar: i ? 13 : 15,
  })),
  { name: '白马路交会', coach: 3, m: 2645.059, lead: 88.8, seed: 124822, cross: true },
  { name: '站前路自行车', coach: 13, lead: 0, seed: 124816, queue: true },
]
if (process.env.LOCAL_TRAFFIC)
  cases.push({ name: '白马路停放车辆', coach: 0, lead: 0, seed: 124816, local: true })
const results = []
try {
  const page = await browser.newPage()
  await page.route('**/traffic-test.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>Mixed traffic</title>' }),
  )
  await page.goto((process.env.BASE_URL || 'http://127.0.0.1:5194/') + 'traffic-test.html')
  for (const test of cases) {
    const data = test.local
      ? {
          ...JSON.parse(fs.readFileSync('references-private/geo/playable.local.json', 'utf8')),
          edition: 'local',
          anchors: district.anchors,
        }
      : district
    const result = await page.evaluate(
      async ({ data, test }) => {
        const { Network } = await import('/src/city/network.ts')
        const { service } = await import('/src/city/busService.ts')
        const { cityCrowd } = await import('/src/city/life.ts')
        const { separation } = await import('/src/city/busPriority.ts')
        const net = new Network(data)
        const sim = service(net, () => true)
        const ride = sim.fleet[test.coach]
        const nearest = (route, x, z) => {
          let best = Infinity,
            mark = 0
          for (let m = 0; m < route.length; m += 0.05) {
            const p = route.pose(m),
              d = Math.hypot(x - p.x, z - p.z)
            if (d < best) {
              best = d
              mark = m
            }
          }
          if (best > 6) throw Error('Test no longer meets this route')
          return mark
        }
        const target = test.local
          ? nearest(ride.route, net.spawn.bike.x, net.spawn.bike.z) - 9.07
          : test.queue
            ? nearest(ride.route, 2501.862293, -2002.3985)
            : test.m
        // Translate the convoy to the start of each approach. The time loop
        // below never assigns a speed, a pose or a traffic-light phase.
        function start(coach, mark) {
          const route = coach.route
          const line = sim.fleet.filter((b) => b.route === route)
          for (const [i, b] of line.entries()) {
            b.m = route.wrap(((i - line.indexOf(coach)) * route.length) / line.length + mark)
            if (test.queue && b.index === 12) b.m = route.wrap(mark - 10.307)
            if (test.turnCar && b.index === 12) b.m = route.wrap(mark - 10.3)
            Object.assign(b, route.pose(b.m), {
              speed: test.lead ? 8 : 0,
              next: Math.max(
                0,
                route.knots.findIndex((k) => k.at > b.m),
              ),
            })
          }
        }
        start(ride, target - test.lead)
        if (test.cross) {
          const other = sim.fleet[14]
          start(other, nearest(other.route, -5.39, 1.971) - test.lead + ((test.seed % 7) - 3) * 3.5)
        }
        const parked = []
        for (const k of ['bike', 'car'])
          for (const n of k === 'car' ? [-1, 0, 1] : [-0.5, 0.5]) {
            const p = net.spawn[k]
            parked.push({
              x: p.x - n * Math.sin(p.a),
              z: p.z - n * Math.cos(p.a),
              r: k === 'car' ? 0.9 : 0.35,
            })
          }
        const scene = {
          add(g) {
            this.root = g
          },
        }
        const cars = test.queue
          ? new Map([
              [12, { x: 2500.323155, z: -2004.895, a: Math.PI }],
              [13, { x: 2504.975819, z: -2004.895, a: Math.PI }],
              [14, { x: 2495.502311, z: -2004.028158, a: Math.PI }],
              [15, { x: 2519.730128, z: -2004.895, a: Math.PI }],
              [16, { x: 2494.395191, z: -2005.213, a: Math.PI }],
              [17, { x: 2511.892489, z: -2005.447, a: Math.PI }],
            ])
          : new Map()
        if (test.local) {
          // Stop a car behind the player's parked bicycle, midway through
          // a pull-over. Derive this point entirely from the local spawn.
          const p = net.spawn.bike,
            dx = Math.sin(p.a),
            dz = Math.cos(p.a)
          cars.set(12, {
            x: p.x - 2.754 * dx + 0.385 * dz,
            z: p.z - 2.754 * dz - 0.385 * dx,
            a: Math.atan2(-dz, dx),
          })
        }
        const crowd = cityCrowd(scene, data.roads, (x, z) => net.inside(x, z), test.seed, cars)
        crowd.attachTransit(sim, () => ride)
        let recycled = 0,
          minGap = Infinity,
          held = 0,
          longest = 0,
          seconds = 0,
          close = 0
        for (const obj of scene.root.children) {
          let visible = obj.visible
          Object.defineProperty(obj, 'visible', {
            get: () => visible,
            set(value) {
              if (
                visible &&
                !value &&
                Math.hypot(obj.position.x - ride.x, obj.position.z - ride.z) <= 38
              )
                recycled++
              visible = value
            },
          })
        }
        const observer = { ...ride, parked }
        crowd.update(0, 1 / 60, false, observer, 0)
        const distance = test.lead + 39
        const turn = test.turnCar && { right: 0, sweep: 0, maxYaw: 0, maxStep: 0 }
        let previous
        for (let i = 0; i < 60 * 90 && ride.travel < distance; i++) {
          seconds = i / 60
          sim.tick(seconds, 1 / 60)
          if (i % 24 === 23)
            crowd.update(
              seconds + 1 / 60,
              1 / 60,
              false,
              Object.assign(observer, { x: ride.x, z: ride.z }),
              0,
            )
          held = !ride.stop && ride.speed < 0.01 ? held + 1 / 60 : 0
          longest = Math.max(longest, held)
          for (const b of sim.fleet)
            if (b !== ride)
              minGap = Math.min(minGap, separation(ride, { ...b, half: 4.04, width: 1.219 }))
          for (const [j, obj] of scene.root.children.entries()) {
            if (j < 12 || !obj.visible) continue
            if (turn && j === test.turnCar) {
              // Follow the same car across the mouth of Dongzhan Road.
              // Net yaw alone would also pass after steering back and forth.
              const { x, z } = obj.position
              const a = obj.rotation.y
              if (x >= 3149 && x < 3158 && z >= -1406 && z <= -1398) {
                if (previous) {
                  const angle = previous.a - a
                  turn.right += angle
                  turn.sweep += Math.abs(angle)
                  turn.maxYaw = Math.max(turn.maxYaw, Math.abs(angle))
                  turn.maxStep = Math.max(turn.maxStep, Math.hypot(x - previous.x, z - previous.z))
                }
                previous = { x, z, a }
              } else previous = undefined
            }
            const gap = separation(ride, {
              x: obj.position.x,
              z: obj.position.z,
              a: obj.rotation.y + Math.PI / 2,
              half: j < 16 ? 1.95 : 0.895,
              width: j < 16 ? 0.895 : 0.343,
            })
            if (gap < 3) close++
            minGap = Math.min(minGap, gap)
          }
        }
        return {
          name: test.name,
          travel: ride.travel,
          required: distance,
          seconds,
          minGap,
          close,
          recycled,
          longest,
          actors: scene.root.children.length,
          turn,
        }
      },
      { data, test },
    )
    console.log(result)
    results.push(result)
    fs.writeFileSync(dir + 'curb.json', JSON.stringify(results, null, 2))
  }
  for (const r of results) {
    assert.equal(r.actors, 18)
    assert.ok(r.travel >= r.required && r.longest < 20, r.name + ' must clear')
    assert.ok(r.close > 0 && r.minGap > 0, r.name + ' vehicle clearance')
    assert.equal(r.recycled, 0, r.name + ' no nearby recycling')
    if (r.turn) {
      const { right, sweep, maxYaw, maxStep } = r.turn
      assert.ok(right > 1.4 && sweep < 2.2, r.name + ' single right turn')
      assert.ok(maxYaw < 0.08 && maxStep < 0.45, r.name + ' smooth steering and motion')
    }
  }
} finally {
  await browser.close()
}
