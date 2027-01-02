import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const shots = [
    ['west', [-927, 23, 23], [-931, 7, -12], 51],
    ['middle', [-866, 18, 20], [-873, 9, -10], 50],
    ['east', [-783, 19, 18], [-802, 8, -12], 47],
    ['round', [-777, 2.33, 2.9], [-794, 8.3, -11], 63],
    ['street', [-840, 1.78, 2.44], [-877, 6.8, -12.2], 61],
    ['yard', [-947.1, 1.73, -19.9], [-946.2, 1.91, -26.9], 67],
    ['lane', [-935.5, 2.4, -20.1], [-948.9, 1.55, -21.3], 62],
    ['north', [-758, 2.25, 2.4], [-771, 7.2, -42], 66],
  ]
  for (const [name, eye, target, fov] of shots) {
    await page.evaluate(
      ([eye, target, fov]) => {
        Object.assign(qa.s.person, { x: target[0], z: -5.7, a: 0 })
        qa.cam(eye, target, fov)
      },
      [eye, target, fov],
    )
    await snap(name)
  }
  if (!process.env.BASELINE) {
    const yards = await page.evaluate(() => {
      const { net, drive } = qa
      const lots = Array.from(net.dajie.keys())
      return [
        [1, 3.82, 1],
        [2, 4.6, -1],
        [4, 3.49, 1],
        [6, 4.34, -1],
      ].map(([i, gap, side]) => {
        const [x, z, , w, d] = lots[i]
        const gate = z - d / 2 - gap
        const u = x + side * Math.min(12.58, w - 1.16) * 0.19
        const clear = (x, z) => drive.clear({ x, z, a: 0 }, 'walk', false)
        const path = Array.from({ length: 20 }, (_, j) => clear(u, gate + 1.6 - j * 0.2)).every(Boolean)
        return { i, path, walls: !clear(u + 1.51, gate) && !clear(u - 1.51, gate) }
      })
    })
    assert.deepEqual(
      yards.filter((r) => !r.path || !r.walls),
      [],
    )
    const lane = await page.evaluate(() => {
      const bad = []
      for (let x = -950; x <= -879; x += 0.25)
        if (!qa.drive.clear({ x, z: -19.54, a: 0 }, 'walk', false)) bad.push(x)
      return bad
    })
    assert.deepEqual(lane, [])
    const shop = await page.evaluate(() => {
      const { net, drive, s } = qa
      const [[x, z, , w, d]] = [...net.shopRooms].find(([, i]) => i === -29)
      const t = (a, b) => drive.clear({ x: x + a, z: z + b, a: 0 }, 'walk', false)
      const start = z + d / 2 + 1
      Object.assign(s.person, { x, z: start, a: 0 })
      const walk = (dir) => {
        for (let i = 0; i < 185; i++) drive.tick(1 / 60, dir, 0, false, false)
      }
      walk(1)
      const name = net.recordAt(s.person.x, s.person.z)?.name
      const inside = net.indoors(s.person.x, s.person.z)
      qa.action('KeyE')
      const card = document.querySelector('#dialog.record')?.textContent.includes('小满花店')
      document.querySelector('#dialog button#close')?.click()
      const barrier =
        !t(w / 2 - 0.14, 0) &&
        !t(-w / 2 + 0.1, 0) &&
        !t(w / 3, d / 2 - 0.08) &&
        !t(0, -2.34) &&
        !t(-w / 2 + 0.68, 0.39)
      walk(-1)
      const returned = !net.indoors(s.person.x, s.person.z) && Math.abs(s.person.z - start) < 0.06
      return { name, inside, card, barrier, returned, x, z, d }
    })
    console.log(shop)
    assert.ok(shop.inside && shop.card && shop.barrier && shop.returned)
    for (const [name, eye, look, fov] of [
      ['shop', [-0.2, 1.86, 11.37], [0.5, 2.19, 3.14], 53],
      ['atelier', [-0.84, 1.71, 3.95], [0.24, 1.32, -1.35], 69],
      ['bouquet', [0.15, 1.49, 0.53], [-2.83, 1.21, -0.728], 64],
    ]) {
      await page.evaluate(
        ({ shop, eye, look, fov }) => {
          const at = ([x, y, z]) => [shop.x + x, y, shop.z + z]
          qa.cam(at(eye), at(look), fov)
        },
        { shop, eye, look, fov },
      )
      await snap(name)
    }
    const checks = await page.evaluate(() => {
      const { net, drive } = qa
      const test = (x, z) => drive.clear({ x, z, a: 0 }, 'walk', false)
      return [...net.dajie].map(([lot, profile]) => {
        const [x, z, , , d] = lot
        return {
          x,
          levels: profile.floors,
          roof: profile.roof,
          blocked: !test(x, profile.round ? z - d / 2 + 0.05 : z),
          pavement: test(x, z + d / 2 + 1.35),
        }
      })
    })
    if (process.env.FULL_DAJIE) {
      for (const [i, { x }] of checks.entries()) {
        await page.evaluate(
          ([x, i]) => {
            const [, , , , , h] = [...qa.net.dajie.keys()][i]
            const height = 0.47 * h
            const close = [2, 4, 5, 9, 10].includes(i)
            Object.assign(qa.s.person, { x: x + 2, z: -6, a: 0 })
            qa.cam(
              [x, Math.min(10, height + 0.4), close ? 3.3 : 6.6],
              [x, height, -8],
              Math.min(
                85,
                Math.max(43, (2 * Math.atan((h + 2) / (close ? 22.3 : 28.6)) * 180) / Math.PI),
              ),
            )
          },
          [x, i],
        )
        await snap('front-' + (i + 1))
      }
    }
    fs.writeFileSync(dir + 'dajie.json', JSON.stringify(checks, null, 2))
    assert.deepEqual(
      checks.map((t) => t.levels),
      [2, 6, 2, 6, 3, 4, 5, 6, 4, 5, 4, 6],
    )
    assert.deepEqual(
      checks.flatMap((t, i) => (t.roof === 'pitched' ? [i] : [])),
      [4, 10],
    )
    assert.deepEqual(
      checks.filter((t) => !t.blocked || !t.pavement),
      [],
    )
    console.log('Checked', checks.length, 'facades, roof types and pedestrian clearances')
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
