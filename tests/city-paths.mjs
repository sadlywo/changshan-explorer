import { boot, issues, dir } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { browser, page } = await boot()
try {
  const checks = await page.evaluate(() => {
    const { net, tour, drive, s, jump } = qa,
      attempts = [],
      failed = [],
      errors = [],
      routes = []
    for (let i = 0; i < net.stops.length; i++)
      for (const m of ['walk', 'bike', 'car']) {
        const ok = jump(i, m)
        if (!ok || !drive.clear(drive.pos(), m, false)) failed.push([i, m, drive.pos()])
        attempts.push([i, m, ok])
      }
    s.bike = { x: -5000, z: -5000, a: 0 }
    let n = 0
    const tested = new Set()
    for (let i = 1; i < net.stops.length; i++) {
      const path = tour.path(net.stops[0], net.stops[i], true)
      let miles = 0,
        blocks = 0
      for (let j = 1; j < path.length; j++) {
        const [x, z] = path[j - 1],
          [X, Z] = path[j]
        const len = Math.hypot(X - x, Z - z)
        miles += len
        const k = [x, z, X, Z].join()
        if (tested.has(k)) continue
        tested.add(k)
        const a = Math.atan2(x - X, z - Z)
        for (let t = 0; t < len; t += 1.5) {
          const p = { x: x + ((X - x) * t) / len, z: z + ((Z - z) * t) / len, a }
          n++
          if (!drive.clear(p, 'car', false)) {
            blocks++
            if (errors.length < 42) errors.push([i, p.x.toFixed(2), p.z.toFixed(2)])
          }
        }
      }
      routes.push([i, net.stops[i].name, Math.round(miles), blocks])
    }
    // Check every route, including paths that never pass through Baima Road.
    // Sample each distinct directed segment just once per vehicle shape.
    s.car = { x: -5000, z: -5000, a: 0 }
    const samples = { walk: 0, bike: 0, car: 0 }
    const blocked = []
    for (const car of [false, true]) {
      const done = new Set()
      for (const from of net.stops)
        for (const to of net.stops) {
          if (from === to) continue
          const path = tour.path(from, to, car)
          for (let j = 1; j < path.length; j++) {
            const [x, z] = path[j - 1],
              [X, Z] = path[j]
            const key = [x, z, X, Z].join()
            if (done.has(key)) continue
            done.add(key)
            const len = Math.hypot(x - X, z - Z)
            const a = Math.atan2(x - X, z - Z)
            for (const mode of car ? ['car'] : ['walk', 'bike']) {
              for (let d = 0; d < len; d += 0.9) {
                const p = { x: x + ((X - x) * d) / len, z: z + ((Z - z) * d) / len, a }
                samples[mode]++
                if (!drive.clear(p, mode, false)) {
                  blocked.push({
                    from: from.name,
                    to: to.name,
                    mode,
                    x: +p.x.toFixed(2),
                    z: +p.z.toFixed(2),
                    road: net.nearest(p.x, p.z)?.seg.r.n,
                  })
                  break
                }
              }
            }
          }
        }
    }
    return { attempts, failed, errors, routes, n, samples, blocked }
  })
  console.log(checks.failed, checks.errors.slice(0, 17), checks.routes, checks.n)
  fs.writeFileSync(dir + 'paths.json', JSON.stringify(checks, null, 2))
  assert.deepEqual(issues, [])
  assert.deepEqual(checks.failed, [])
  assert.deepEqual(checks.errors, [])
  console.log(checks.samples, checks.blocked.length)
  assert.deepEqual(checks.blocked.slice(0, 8), [])
} finally {
  await browser.close()
}
