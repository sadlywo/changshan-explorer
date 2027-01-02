import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'
import district from '../src/city/illustration.json' with { type: 'json' }

// This test imports city modules from Vite directly. It does not need a
// production build, a saved player or an animation frame per simulation step.
const dir = 'output/playwright/' + (process.env.RUN || 'traffic-yield') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
const districts = [district]
if (process.env.LOCAL_TRAFFIC) {
  const local = JSON.parse(fs.readFileSync('references-private/geo/playable.local.json', 'utf8'))
  districts.push({ ...local, edition: 'local', anchors: district.anchors })
}
try {
  const page = await browser.newPage()
  const home = process.env.BASE_URL || 'http://127.0.0.1:5194/'
  await page.route('**/traffic-test.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Traffic test</title>' }),
  )
  await page.goto(home + 'traffic-test.html')
  const results = []
  const lines = ['B1', 'B2', 'B3']
  if (process.env.LINE) assert.ok(lines.includes(process.env.LINE))
  for (const data of districts)
    for (const line of process.env.LINE ? [process.env.LINE] : lines) {
      const result = await page.evaluate(
        async ({ data, line, fleetIndex }) => {
          const { Network } = await import('/src/city/network.ts')
          const { service } = await import('/src/city/busService.ts')
          const { cityCrowd } = await import('/src/city/life.ts')
          const { flag } = await import('/src/city/intersection.ts')
          if (data.edition === 'illustration')
            for (const r of data.roads) {
              if (r.n === '白马路')
                for (const dx of [-1, 1]) flag(r, 0, 0, dx, 0, { axis: 0, line: 10 })
              if (r.n === '大桥路') flag(r, 0, -165, 0, -1, { axis: 1, line: 10 })
            }
          const net = new Network(data)
          const sim = service(net, () => true)
          const ride = sim.fleet.filter((b) => b.route.no === line)[fleetIndex]
          const scene = {
            add(group) {
              this.root = group
            },
          }
          const crowd = cityCrowd(scene, data.roads, (x, z) => net.inside(x, z))
          crowd.attachTransit(sim, () => ride)
          // A recycled actor can be reused within the same frame. Count
          // visibility transitions at the model, before the next placement.
          // Measure this at simulation time, not just on a rendered frame.
          const counts = () => ({ appearances: 0, recycled: 0, near: 0 })
          const traffic = { walk: counts(), car: counts(), bike: counts() }
          const recoveries = []
          for (const [i, actor] of scene.root.children.entries()) {
            const stats = traffic[i < 12 ? 'walk' : i < 16 ? 'car' : 'bike']
            let visible = actor.visible
            Object.defineProperty(actor, 'visible', {
              get: () => visible,
              set(value) {
                if (value === visible) return
                if (value) stats.appearances++
                else {
                  stats.recycled++
                  if (Math.hypot(actor.position.x - ride.x, actor.position.z - ride.z) <= 38) {
                    stats.near++
                    recoveries.push({ actor: i, time, x: actor.position.x, z: actor.position.z })
                  }
                }
                visible = value
              },
            })
          }
          crowd.update(0, 1 / 60, false, ride, 0)
          let hold = 0,
            longest = 0,
            last,
            overlap = 0,
            nearPasses = 0,
            minGap = Infinity,
            time = 0
          const stops = [],
            examples = []
          const body = (c, angle, l, w) => [c.x, c.z, Math.cos(angle), Math.sin(angle), l, w]
          function check(a, b, kind) {
            const [x, z, c, s, l, w] = a,
              [u, v, d, e, m, h] = b
            const dx = u - x,
              dz = v - z
            if (Math.abs(dx) > 14 || Math.abs(dz) > 14) return
            const dot = Math.abs(c * d + s * e),
              cross = Math.abs(c * e - s * d)
            const gap = Math.max(
              Math.abs(c * dx - s * dz) - l - m * dot - h * cross,
              Math.abs(s * dx + c * dz) - w - h * dot - m * cross,
              Math.abs(d * dx - e * dz) - m - l * dot - w * cross,
              Math.abs(e * dx + d * dz) - h - w * dot - l * cross,
            )
            minGap = Math.min(minGap, gap)
            if (gap > 0) {
              if (gap < 2.5) nearPasses++
              return
            }
            overlap++
            if (examples.length < 6 && (!examples.length || time - examples.at(-1).time > 1))
              examples.push({
                time,
                kind,
                gap,
                x,
                z,
                u,
                v,
                angle: Math.atan2(s, c),
                other: Math.atan2(e, d),
              })
          }
          for (let i = 0; i < 60 * 3000; i++) {
            time = i / 60
            sim.tick(time, 1 / 60)
            // Replay the fastest mode: 24 physics ticks per rendered frame.
            if (i % 24 === 23) crowd.update(time + 1 / 60, 1 / 60, false, ride, 0)
            if (!ride.stop && ride.speed < 0.01) hold += 1 / 60
            else hold = 0
            longest = Math.max(longest, hold)
            if (hold > 48) break
            if (ride.stop && ride.stop !== last) stops.push(ride.stop.name)
            last = ride.stop
            if (stops.length > ride.route.stops.length) break
            if (i % 3) continue
            const b = body(ride, ride.a, 4.04, 1.219)
            for (const other of sim.fleet)
              if (ride !== other) check(b, body(other, other.a, 4.04, 1.219), 'bus')
            for (const [id, obj] of scene.root.children.entries()) {
              if (!obj.visible || id < 12) continue
              check(
                b,
                body(
                  obj.position,
                  obj.rotation.y + Math.PI / 2,
                  id < 16 ? 1.95 : 0.895,
                  id < 16 ? 0.895 : 0.343,
                ),
                id < 16 ? 'car' : 'bike',
              )
            }
          }
          const blocked = scene.root.children
            .filter((o) => o.visible)
            .map((o) => [o.position.x, o.position.z, o.rotation.y])
            .filter(([x, z]) => Math.hypot(ride.x - x, ride.z - z) < 12)
          const sequence = ride.route.stops.map((s) => s.name)
          const start = sequence.indexOf(stops[0])
          return {
            edition: data.edition,
            line,
            coach: ride.index,
            actors: scene.root.children.length,
            traffic,
            recoveries,
            stops,
            time,
            nearPasses,
            overlap,
            minGap,
            longest,
            examples,
            final: { progress: ride.m, x: ride.x, z: ride.z, a: ride.a, blocked },
            completed:
              stops.length === sequence.length + 1 &&
              stops.every((stop, i) => stop === sequence[(i + start) % sequence.length]),
          }
        },
        { data, line, fleetIndex: Number(process.env.FOLLOW || 0) },
      )
      results.push(result)
      const { edition, time, nearPasses, overlap, minGap, longest, completed } = result
      console.log(
        JSON.stringify({
          edition,
          line,
          time,
          nearPasses,
          overlap,
          minGap,
          longest,
          completed,
          traffic: result.traffic,
        }),
      )
      fs.writeFileSync(dir + 'traffic.json', JSON.stringify(results, null, 2))
    }
  assert.ok(
    results.every((r) => r.completed),
    'every line must complete a full circuit',
  )
  assert.ok(
    results.every((r) => r.overlap === 0),
    'no bus should intersect another vehicle',
  )
  assert.ok(
    results.every(
      (r) =>
        r.actors === 18 &&
        r.traffic.walk.appearances >= 12 &&
        r.traffic.car.appearances >= 4 &&
        r.traffic.bike.appearances >= 2 &&
        r.nearPasses > 0,
    ),
    'exercise all 12 pedestrians, 4 cars and 2 bikes with passing traffic',
  )
  assert.ok(
    results.every((r) => r.recoveries.length === 0),
    'no nearby actor should be recycled within 38 m of the passenger',
  )
} finally {
  await browser.close()
}
