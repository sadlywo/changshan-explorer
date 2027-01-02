import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, dir, issues } from './edge.mjs'

const mobile = process.env.MOBILE === '1'
const { browser, page, snap } = await boot(mobile)
const click = (s) => (mobile ? page.tap(s) : page.click(s))
const results = []
try {
  await click('#start')
  const stops = await page.evaluate(() =>
    qa.bus.sim.routes.find((r) => r.no === 'B3').stops.map((s) => s.id),
  )
  for (const id of ['ximen', 'eastBites', 'eastStay']) {
    await click('#busCity')
    await click('[data-line="2"]')
    await click('[data-stop="' + stops.indexOf(id) + '"]')
    const path = await page.evaluate((id) => {
      const { net, s, drive, bus } = qa
      const here = bus.sim.platform(s.person)
      const p = net.sites[id],
        c = Math.cos(p.a),
        d = Math.sin(p.a),
        q = s.person
      const uv = () => [(q.x - p.x) * c - (q.z - p.z) * d, (q.x - p.x) * d + (q.z - p.z) * c]
      const go = ([u, v]) => {
        const x = p.x + u * c + v * d,
          z = p.z - u * d + v * c
        const gap = () => Math.hypot(x - q.x, z - q.z)
        q.a = Math.atan2(q.x - x, q.z - z)
        // Actual pace varies at the threshold and while stepping around
        // another person. Keep walking to the target, never warp the player.
        for (let k = Math.ceil(gap() * 60) + 30; k > 0 && gap() > 0.02; k--) {
          q.a = Math.atan2(q.x - x, q.z - z)
          drive.tick(1 / 60, 1, 0, false, false)
        }
        drive.stop()
        return { goal: [u, v], actual: uv(), gap: gap(), room: net.recordAt(q.x, q.z)?.name }
      }
      const start = uv()
      // Choose a clear strip of pavement between the shopfronts and the
      // signpost. The offset of individual street trees varies by edition.
      const clear = (u, v) => {
        const x = p.x + u * c + v * d,
          z = p.z - u * d + v * c
        return qa.city.allowed(x, z, 0.36) && drive.clear({ x, z, a: p.a }, 'walk', true)
      }
      const pavement =
        Array.from(
          { length: 47 },
          (_, i) => (id === 'ximen' ? 6.36 : 7.27) + (i % 2 === 0 ? -1 : 1) * Math.ceil(i / 2) * 0.127,
        ).find((v) => {
          if (v < 5.85 || v > start[1] + 0.78) return false
          for (let i = 0; i <= 96; i++)
            if (
              !clear(start[0], start[1] + (i / 96) * (v - start[1])) ||
              !clear((start[0] * i) / 96, v)
            )
              return false
          return true
        }) ?? 6.36
      const target = id === 'ximen' ? 4.72 : 4.21
      const door =
        [0, 0.35, -0.35, 0.68, -0.68, 0.92, -0.92].find((u) => {
          for (let v = target; v <= pavement; v += 0.05) if (!clear(u, v)) return false
          return true
        }) ?? 0
      const walk = [
        [start[0], pavement],
        [door, pavement],
        [door, target],
      ].map(go)
      return { station: here?.stop.id, route: here?.route.no, start, walk }
    }, id)
    console.log(JSON.stringify(path))
    results.push(path)
    await snap(id)
  }
  assert.deepEqual(issues, [])
  for (const r of results) {
    assert.equal(r.route, 'B3')
    assert.equal(r.station, ['ximen', 'eastBites', 'eastStay'][results.indexOf(r)])
    assert.ok(
      r.walk.every((x) => x.gap < 0.14),
      JSON.stringify(r),
    )
    assert.ok(r.walk[2].room)
  }
} finally {
  fs.writeFileSync(dir + 'walk.json', JSON.stringify({ results, issues }, null, 2))
  await browser.close()
}
