import fs from 'node:fs'
import assert from 'node:assert/strict'
import { boot, dir, issues } from './edge.mjs'
const mobile = process.env.MOBILE === '1'
const { page, browser, snap } = await boot(mobile)
const click = (s) => (mobile ? page.tap(s) : page.click(s))
try {
  if (process.env.LOCAL_MALL) {
    const local = fs.readFileSync('references-private/geo/playable.local.json', 'utf8')
    await page.route('**/?qa=1', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(
        /(<script type="application\/json" id="urban-data">)[\s\S]*?<\/script>/,
        (_, head) => head + local.replaceAll('<', '\\u003c') + '</script>',
      )
      await route.fulfill({ response, body })
    })
    await page.reload()
    await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 60000 })
    assert.notEqual(await page.evaluate(() => qa.net.data.edition), 'illustration')
  }
  await page.click('#start')
  const walk = async (back) =>
    page.evaluate((back) => {
      const { net, drive, v, s } = qa
      const { x, z, a } = net.sites.mall,
        c = Math.cos(a),
        r = Math.sin(a)
      const world = ([u, t]) => ({ x: x + c * u + r * t, z: z - r * u + c * t, a })
      const path = [
        [-16.28, 14.16],
        [-16.28, 3.623],
        [-16.28, -10.24],
        [8.391, -10.24],
        [13.916, -10.24],
        [21.49, -10.24],
        [21.49, -6.723],
        [21.49, -3.493],
        [21.49, 0.139],
        [21.49, 3.799],
        [21.49, 5.362],
      ]
      if (!back)
        qa.jump(
          net.stops.findIndex((pt) => pt.name === '东方广场'),
          'walk',
        )
      drive.stop()
      v.first = true
      const p = s.person
      if (!back) Object.assign(p, world(path[0]))
      const route = back ? path.reverse() : path
      const trace = []
      let maxRise = 0
      for (const q of route.slice(1)) {
        const next = world(q)
        p.a = Math.atan2(p.x - next.x, p.z - next.z)
        const n = Math.round((Math.hypot(p.x - next.x, p.z - next.z) * 60) / 1.58)
        for (let j = 0; j < n; j++) {
          const y = net.y(p.x, p.z)
          drive.tick(1 / 60, 1, 0, false, false)
          maxRise = Math.max(maxRise, Math.abs(y - net.y(p.x, p.z)))
        }
        trace.push({
          q,
          err: Math.hypot(p.x - next.x, p.z - next.z),
          h: net.y(p.x, p.z),
          indoor: net.indoors(p.x, p.z),
          name: net.recordAt(p.x, p.z)?.name,
        })
      }
      if (!back) p.a = a + Math.PI / 2
      drive.stop()
      const misses = [
        [12.771, -9.236],
        [18.54, -12.681],
        [19.453, -8.61],
        [19.51, -7.419],
        [19.887, 0.139],
        [22.51, -4.284],
        [20.761, 6.552],
      ].filter((p) => drive.clear(world(p), 'walk', false))
      return { trace, maxRise, misses }
    }, back)
  const entry = await walk(false)
  console.log(
    'arrival',
    entry.trace.at(-1),
    entry.trace.filter((p) => p.err > 0.026),
    entry.misses,
    entry.maxRise,
  )
  if (!process.env.SHOTS_ONLY) {
    await page.evaluate(async () => {
      for (let i = 0; i < 16; i++) await new Promise(requestAnimationFrame)
    })
    if (mobile) await click('#prompt')
    else await page.keyboard.press('e')
    await page.waitForSelector('#close', { timeout: 4800 })
    await snap('record')
    assert.match(await page.locator('#dialog').textContent(), /炭香烤肉/)
    const account = () => page.evaluate(() => [qa.s.money, qa.s.served, qa.s.bag.length])
    const [money, served, count] = await account()
    await click('#hotplate')
    assert.ok(await page.isDisabled('#serveGrill'))
    await click('#beef')
    await click('#close')
    assert.deepEqual(await account(), [money, served, count])
    if (mobile) await click('#prompt')
    else await page.keyboard.press('e')
    await click('#hotplate')
    // Leave the first serving too long. A burnt piece must be replaceable for free.
    await click('#beef')
    await page.waitForFunction(
      () => document.querySelector('#beef')?.innerText.includes('重烤'),
      null,
      {
        timeout: 35000,
      },
    )
    assert.ok(await page.isDisabled('#serveGrill'))
    assert.deepEqual(await account(), [money, served, count])
    for (const b of ['#beef', '#sausage']) await click(b)
    if (!process.env.NO_SCREENSHOTS) await snap('game')
    for (let i = 0; i < 2; i++) {
      for (const b of ['#beef', '#sausage']) {
        await page.waitForSelector(b + '[data-ready=true]', { timeout: 27000 })
        await click(b)
      }
    }
    assert.deepEqual(await account(), [money, served, count])
    assert.ok(await page.isEnabled('#serveGrill'))
    await click('#serveGrill')
    assert.deepEqual(await account(), [money - 15, served + 1, count + 1])
    const saved = await page.evaluate(() => {
      const { net, decode } = qa,
        slot = net.data.edition === 'illustration' ? 'cs-roam-illustration-v1' : 'cs-roam-urban-v1'
      const s = decode(localStorage.getItem(slot))
      return [s.money, s.served, s.bag.at(-1)]
    })
    assert.deepEqual(saved, [money - 15, served + 1, { name: '烤肉双拼', count: 1 }])
    console.log('烤焦重试、两份翻面、取消、打包、存档', saved)
  }
  const exit = await walk(true)
  fs.writeFileSync(dir + 'route.json', JSON.stringify({ entry, exit }, null, 2))
  if (!process.env.NO_SCREENSHOTS) {
    await page.keyboard.press('h')
    for (const [id, eye, to, fov] of [
      ['shop', [21.391, 10.769, -12.276], [20.726, 11.066, -8.521], 63],
      ['entrance', [22.216, 10.743, -11.527], [20.02, 10.919, -8.54], 69],
      ['inside', [21.802, 10.729, -7.786], [20.655, 10.421, -1.973], 72],
      ['table', [21.32, 10.698, -3.934], [19.677, 10.026, -3.437], 64],
      ['grill', [20.822, 10.743, -3.751], [19.877, 10.075, -3.446], 53],
      ['sausages', [20.822, 10.743, 0.322], [19.877, 10.075, 0.139], 53],
      ['tea', [21.513, 10.782, 4.512], [20.44, 10.614, 6.441], 65],
      ['return', [21.619, 10.82, 2.092], [20.761, 10.273, -2.662], 71],
      ['condiments', [21.177, 10.811, -5.253], [22.4, 10.23, -4.213], 72],
      ['aisle', [6.161, 6.171, -10.723], [12.071, 6.668, -9.52], 71],
      ['climb', [9.464, 6.291, -10.226], [14.641, 8.869, -10.239], 66],
      ['landing', [13.822, 8.492, -10.244], [19.461, 11.147, -10.292], 66],
      ['bagshop', [17.356, 6.187, -7.124], [15.438, 6.438, -3.203], 76],
      ['bags', [17.053, 6.258, -2.632], [14.886, 5.899, 0.668], 68],
      ['outdoors', [-16.012, 1.778, 14.173], [-16.275, 2.767, 6.342], 64],
    ]) {
      await page.evaluate(
        ([eye, to, fov]) => {
          const { x, z, a } = qa.net.sites.mall,
            c = Math.cos(a),
            s = Math.sin(a)
          const point = ([u, y, t]) => [x + c * u + s * t, y, z - s * u + c * t]
          qa.cam(point(eye), point(to), fov)
        },
        [eye, to, fov],
      )
      await snap(id)
    }
  }
  for (const r of [entry, exit]) {
    assert.ok(
      r.trace.every((p) => p.err < 0.031),
      JSON.stringify(r),
    )
    assert.ok(r.maxRise < 0.17)
    assert.deepEqual(r.misses, [])
  }
  assert.ok(Math.abs(entry.trace.at(-1).h - 9.18) < 0.001)
  assert.equal(exit.trace.at(-1).indoor, false)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
