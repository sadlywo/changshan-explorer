// Run fixed-step journeys on the actual vehicle physics. Rendering and pedestrians
// do not advance inside this synchronous test. See city-route for live traffic.
import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { page, browser } = await boot()
try {
  const report = await page.evaluate(() => {
    const { drive, tour, net, s, v } = qa
    const drives = []
    const outcomes = []
    for (const from of net.stops)
      for (const to of net.stops)
        if (from !== to)
          for (const car of [true, false]) {
            const path = tour.path(from, to, car)
            if (path.length < 1) outcomes.push([from.name, to.name, car])
          }
    const seeds = [
      [0, 11],
      [0, 6],
      [0, 13],
      [0, 14],
      [0, 15],
      [11, 0],
      [13, 0],
      [0, 4, 'bike'],
      [4, 6, 'bike'],
      [0, 8, 'bike'],
      [8, 9, 'bike'],
      [9, 12, 'bike'],
      [12, 0, 'bike'],
    ]
    for (const [a, b, mode = 'car'] of seeds) {
      s.mode = mode
      s[mode === 'car' ? 'bike' : 'car'] = { x: -5000, z: -5000, a: 0 }
      const line = tour.path(net.stops[a], net.stops[b], mode === 'car')
      const path = []
      for (let j = 1; j < line.length; j++) {
        const [x, z] = line[j - 1],
          [X, Z] = line[j],
          len = Math.hypot(x - X, z - Z)
        for (let d = 0; d < len; d += 0.69)
          path.push({ x: x + ((X - x) * d) / len, z: z + ((Z - z) * d) / len })
      }
      const p = (s[mode] = { ...path[0], a: Math.atan2(path[0].x - path[1].x, path[0].z - path[1].z) })
      drive.stop()
      let j = 0,
        t = 0,
        idle = 0
      const start = v.distance
      function angle(i) {
        const q = path[Math.min(path.length - 1, i)]
        const change = p.a - Math.atan2(p.x - q.x, p.z - q.z)
        return Math.atan2(Math.sin(change), Math.cos(change))
      }
      while (j < path.length - 3 && t < 100000) {
        const gap = (i) => Math.hypot(p.x - path[i].x, p.z - path[i].z)
        for (let i = j + 1; i < Math.min(j + 16, path.length); i++) {
          if (gap(i) < gap(j)) j = i
        }
        const delta = angle(j + (mode === 'bike' ? 4 : 7)),
          curve = Math.max(Math.abs(angle(j + 19)), Math.abs(delta))
        const limit = curve > 0.24 ? 3.4 : curve > 0.07 ? 7.1 : 11.4
        const right = Math.max(-1, Math.min(1, delta * 2.68))
        drive.tick(1 / 60, v.speed < limit ? 1 : 0, right, false, v.speed > limit + 0.9)
        idle = v.speed < 0.1 ? idle + 1 : 0
        t++
        if (idle > 40) break
      }
      drives.push({
        mode,
        from: net.stops[a].name,
        to: net.stops[b].name,
        metres: Math.round(v.distance - start),
        arrived: j >= path.length - 3,
        steps: t,
        where: [p.x, p.z],
        ...(j < path.length - 3
          ? {
              j,
              path: path.slice(Math.max(0, j - 4), j + 9),
              road: net.nearest(p.x, p.z)?.seg.r.n,
              heading: p.a,
              static: drive.clear(p, mode, false),
              ahead: drive.clear({ ...path[j + 1], a: p.a }, mode, false),
              blocks: path
                .filter(
                  (q, i) =>
                    i + 1 < path.length &&
                    !drive.clear(
                      { ...q, a: Math.atan2(q.x - path[i + 1].x, q.z - path[i + 1].z) },
                      mode,
                      false,
                    ),
                )
                .slice(0, 6),
            }
          : {}),
      })
    }
    return { pairs: net.stops.length * (net.stops.length - 1) * 2, outcomes, drives }
  })
  console.log(report)
  fs.writeFileSync(dir + 'crossing.json', JSON.stringify(report, null, 2))
  assert.deepEqual(issues, [])
  assert.deepEqual(report.outcomes, [])
  assert.ok(report.drives.every((d) => d.arrived))
} finally {
  await browser.close()
}
