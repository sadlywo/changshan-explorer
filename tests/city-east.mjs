import { boot, issues, dir } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const mobile = process.env.MOBILE === '1'
const { browser, page, snap } = await boot(mobile)
const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
try {
  await click('#start')
  const log = []
  for (const key of ['eastBites', 'eastStay']) {
    const hotel = key === 'eastStay'
    const path = hotel
      ? [
          [0, 8.43],
          [0, 4.793],
          [-4.147, 4.793],
          [-4.147, 2.768],
          [-4.147, 0.421],
          [-4.147, -1.516],
          [-4.147, -4.476],
          [0.75, -4.476],
          [0.75, -1.296],
        ]
      : [
          [0, 8.43],
          [0, 4.121],
          [0, 1.613],
          [0, -1.545],
        ]
    const walls = hotel
      ? [
          [-3.046, 2.191],
          [-3.043, -1.882],
          [1.464, 1.131],
          [0.208, 2.383],
          [-2.31, -1.963],
          [3.745, -0.33],
          [-4.59, 5.413],
        ]
      : [
          [-3.458, 1.692],
          [3.456, -0.476],
          [0.214, -2.732],
          [1.761, 4.328],
          [-2.019, 5.475],
          [4.76, -3.55],
        ]
    const walk = async (back) =>
      page.evaluate(
        ({ key, path, walls, back }) => {
          const { s, net, drive, v } = qa
          if (!back) qa.jump(net.extraStops.get(key), 'walk')
          v.first = true
          const { x, z, a } = net.sites[key],
            c = Math.cos(a),
            r = Math.sin(a)
          const world = ([u, t]) => ({ x: x + c * u + r * t, z: z - r * u + c * t, a })
          const p = s.person
          drive.stop()
          const trace = [],
            ys = []
          for (const loc of (back ? [...path].reverse() : path).slice(1)) {
            const next = world(loc)
            p.a = Math.atan2(p.x - next.x, p.z - next.z)
            const n = Math.round((Math.hypot(p.x - next.x, p.z - next.z) * 60) / 1.58)
            for (let i = 0; i < n; i++) {
              drive.tick(1 / 60, 1, 0, false, false)
              if (key === 'eastStay' && net.indoors(p.x, p.z)) ys.push(net.y(p.x, p.z))
            }
            trace.push({
              loc,
              error: Math.hypot(p.x - next.x, p.z - next.z),
              name: net.recordAt(p.x, p.z)?.name,
              indoor: net.indoors(p.x, p.z),
              h: net.y(p.x, p.z),
            })
          }
          drive.stop()
          const holes = walls.filter((pt) => drive.clear(world(pt), 'walk', false))
          return {
            key,
            back,
            trace,
            holes,
            maxStep: Math.max(0, ...ys.slice(1).map((y, j) => Math.abs(y - ys[j]))),
          }
        },
        { key, path, walls, back },
      )
    const row = await walk(false)
    console.log('arrived', key, row.trace.at(-1), row.holes, row.maxStep)
    log.push(row)
    if (hotel) {
      assert.match(row.trace[0].name, /前台/)
      assert.match(row.trace[2].name, /楼梯/)
      assert.match(row.trace.at(-1).name, /双床房/)
    } else assert.match(row.trace.at(-1).name, /晴记小馆/)
    // Streaming the next street may consume the first few frames after a jump.
    // Face the desk and let the live camera settle before opening a modal.
    await page.evaluate(async (hotel) => {
      if (hotel) qa.s.person.a = qa.net.sites.eastStay.a + Math.PI / 2
      for (let i = 0; i < 18; i++) await new Promise(requestAnimationFrame)
    }, hotel)
    if (!process.env.SHOTS_ONLY) {
      if (mobile) await click('#prompt')
      else await page.keyboard.press('e')
      const button = hotel ? '#openPC' : '#seeMenu'
      await page.waitForSelector(button, { timeout: 4500 })
      await snap(key + '-card')
      await click(button)
      if (hotel) {
        if (mobile) {
          await click('#trialRun')
          await click('#trialLeft')
        } else {
          await page.keyboard.press('Space')
          await page.keyboard.press('ArrowLeft')
        }
        await page.waitForTimeout(485)
        assert.ok(await page.locator('#trialRun').isDisabled())
        await click('#trialRight')
        if (mobile) await click('#trialRight')
        else await page.keyboard.press('d')
        await page.waitForTimeout(401)
        await snap('race')
        if (process.env.FULL_RACE) {
          await page.waitForFunction(() => !document.querySelector('#trialRun')?.disabled, null, {
            timeout: 65000,
          })
          await snap('finished')
        }
        await click('#close')
        await page.waitForSelector('#trial', { state: 'detached' })
        if (mobile) await click('#prompt')
        else await page.keyboard.press('e')
        await click('#innRest')
        await page.waitForSelector('#dialog', { state: 'hidden' })
        assert.ok((await page.evaluate(() => qa.s.hour)) >= 16)
      } else {
        assert.match(await page.locator('#dialog').textContent(), /贡面/)
        assert.match(await page.locator('#dialog').textContent(), /菜粿/)
        await snap('menu')
        await click('#dish1')
        await click('#turnPlate')
        const before = await page.evaluate(() => qa.s.money)
        await click('#payMeal')
        assert.ok((await page.evaluate(() => qa.s.money)) < before)
      }
    }
    log.push(await walk(true))
  }
  fs.writeFileSync(dir + 'east-walk.json', JSON.stringify(log, null, 2))
  if (!process.env.NO_SCREENSHOTS) {
    await page.keyboard.press('h')
    for (const [id, shots] of [
      [
        'eastBites',
        [
          ['bites', [0.121, 1.767, 13.764], [0, 3.003, 5.352], 58],
          ['bites-street', [-4.62, 2.27, 19.81], [0, 4.03, 5.45], 51],
          ['entrance', [0.273, 1.776, 7.021], [0, 1.596, -0.426], 66],
          ['dining', [-0.242, 1.778, 4.106], [0.637, 1.446, -2.651], 72],
          ['counter', [0.219, 1.748, -0.247], [-0.189, 1.585, -2.64], 64],
          ['soup', [0.295, 1.692, -2.019], [0.29, 1.242, -2.668], 46],
          ['cakes', [-0.843, 1.742, -1.732], [-0.978, 1.23, -2.668], 52],
          ['tables', [-1.624, 1.667, 1.038], [-3.61, 1.096, 2.454], 68],
          ['back', [-0.75, 1.774, -1.233], [0.051, 1.302, 4.867], 71],
          ['bites-night', [1.193, 1.718, 13.765], [0, 2.714, 5.22], 56],
        ],
      ],
      [
        'eastStay',
        [
          ['stay', [-0.488, 1.621, 13.667], [0.41, 3.165, 5.346], 57],
          ['stay-street', [-4.62, 2.27, 19.81], [0, 4.03, 5.45], 51],
          ['stay-entry', [0.173, 1.788, 7.02], [0, 1.496, 3.37], 64],
          ['lobby', [0.647, 1.775, 4.77], [-0.834, 1.765, 1.824], 74],
          ['climb', [-4.133, 4.156, 0.413], [-4.111, 6.236, -3.891], 61],
          ['stairs', [-4.144, 1.771, 4.884], [-4.183, 5.362, -2.182], 68],
          ['landing', [-4.178, 6.579, -4.42], [0.697, 6.126, -3.647], 66],
          ['twin', [0.062, 6.432, -3.065], [1.118, 5.985, 0.245], 70],
          ['room', [0.055, 6.531, -4.618], [0.932, 6.236, 0.251], 71],
          ['window', [0.789, 6.591, -3.236], [0.85, 6.286, 2.803], 78],
          ['screen', [-1.04, 6.461, -1.288], [-2.341, 6.313, -1.787], 66],
          ['pc', [0.515, 6.629, -3.137], [-1.862, 6.292, -1.32], 65],
          ['beds', [0.671, 6.524, -2.71], [3.329, 5.52, -0.997], 68],
          ['stay-night', [-0.771, 1.621, 13.967], [0.11, 3.054, 5.376], 56],
          ['room-night', [0.055, 6.531, -4.618], [0.932, 6.236, 0.251], 71],
        ],
      ],
    ]) {
      await page.evaluate((key) => qa.jump(qa.net.extraStops.get(key), 'walk'), id)
      for (const [name, eye, target, fov] of shots) {
        await page.evaluate(
          ([id, name, eye, target, fov]) => {
            const { x, z, a } = qa.net.sites[id],
              c = Math.cos(a),
              r = Math.sin(a)
            if (name === 'bites' || name === 'stay' || name.endsWith('night')) {
              qa.s.hour = name.endsWith('night') ? 20 : 9.55
              qa.sync()
            }
            const world = ([u, y, t]) => [x + c * u + r * t, y, z - r * u + c * t]
            qa.cam(world(eye), world(target), fov)
          },
          [id, name, eye, target, fov],
        )
        await snap(name)
      }
    }
  }
  for (const { trace, holes, maxStep, back } of log) {
    assert.deepEqual(holes, [])
    assert.ok(maxStep < 0.028)
    assert.ok(
      trace.every((p, i) => p.error < 0.051 && p.indoor === (!back || i < trace.length - 1)),
      JSON.stringify(trace),
    )
  }
  assert.ok(Math.abs(log[2].trace.at(-1).h - 4.984) < 0.001)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
