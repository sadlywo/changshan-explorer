import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  const result = await page.evaluate(() => {
    const { net, s, drive, v } = qa
    qa.jump(
      net.stops.findIndex((t) => t.name === '德川行'),
      'walk',
    )
    const { x, z, a } = net.sites.dechuan,
      c = Math.cos(a),
      k = Math.sin(a)
    const at = (u, v) => ({ x: x + c * u + k * v, z: z - k * u + c * v, a })
    const stop = at(0, 18.64)
    drive.stop()
    Object.assign(s.person, stop)
    const points = []
    for (const [u, w] of [
      [0, 6.54],
      [0, 0.15],
      [-4.478, 0.15],
      [4.717, 0.15],
      [0, 0.15],
      [0, -6.46],
      [0, -9.67],
      [0, 0.15],
      [4.72, 0.15],
    ]) {
      const target = at(u, w)
      const p = s.person
      p.a = Math.atan2(p.x - target.x, p.z - target.z)
      const frames = Math.round((Math.hypot(p.x - target.x, p.z - target.z) * 60) / 1.58)
      for (let i = 0; i < frames; i++) drive.tick(1 / 60, 1, 0, false, false)
      drive.stop()
      const r = net.recordAt(p.x, p.z)
      points.push({
        u,
        w,
        d: +Math.hypot(target.x - p.x, target.z - p.z).toFixed(3),
        covered: net.indoors(p.x, p.z),
        name: r?.name,
      })
    }
    const bad = [
      [5.5, -2],
      [-6.496, 0],
      [-4.1, 2.17],
      [-4.41, -2.244],
      [2.31, 1.621],
      [6.68, 2.4],
      [4.81, -3.06],
      [5.72, 1.91],
      [0, -10.8],
    ].filter((q) => drive.clear(at(...q), 'walk', false))
    s.person.a = a - 0.5 * Math.PI
    v.first = true
    return { edition: net.data.edition, points, bad, assets: [s.money, s.bag], hour: s.hour }
  })
  console.log(result)
  fs.writeFileSync(dir + 'points.json', JSON.stringify(result, null, 2))
  assert.deepEqual(
    result.points.filter((t) => t.d > 0.054),
    [],
  )
  assert.deepEqual(
    result.points.map((t) => t.covered),
    [false, true, true, true, true, false, true, true, true],
  )
  assert.deepEqual(result.bad, [])
  await page.waitForFunction(() => qa.stats().near === 'record', null, { timeout: 3100 })
  await page.keyboard.press('e')
  await page.waitForSelector('#innRest')
  await snap('card')
  await page.click('#innRest')
  const rested = await page.evaluate(() => ({ hour: qa.s.hour, assets: [qa.s.money, qa.s.bag] }))
  assert.notEqual(rested.hour, result.hour)
  assert.deepEqual(rested.assets, result.assets)
  await page.reload()
  await page.waitForFunction(() => window.qa?.stats().frame > 3)
  await page.click('#start')
  const back = await page.evaluate(() => ({
    at: qa.net.recordAt(qa.s.person.x, qa.s.person.z)?.name,
    hour: qa.s.hour,
  }))
  console.log(rested.hour, back)
  assert.equal(back.at, '德川行 · 商客房')
  assert.ok(Math.abs(back.hour - rested.hour) < 0.2)
  await page.keyboard.press('h')
  for (const [name, eye, look, fov] of [
    ['dusk', [3.14, 1.69, 0.68], [6.1, 1.477, -1.831], 68],
    ['front', [3.8, 2.05, 23.34], [0, 3.35, 15.8], 53],
    ['east', [-6.6, 1.675, 19.87], [2.08, 3.193, 15.94], 61],
    ['portal', [-4.4, 1.61, 19.128], [0.11, 2.956, 16.025], 67],
    ['axis', [0, 1.804, 8.739], [0, 2.28, 0.15], 65],
    ['pass', [-0.32, 1.712, 1.489], [4.091, 1.723, -0.329], 78],
    ['inn', [3.019, 1.771, 1.239], [5.755, 1.429, -1.669], 69],
    ['wash', [5.589, 1.683, -0.59], [4.975, 1.05, 2.128], 72],
    ['warehouse', [-2.941, 1.746, 0.06], [-6.64, 1.358, 0.117], 78],
    ['handcart', [-5.387, 1.592, -1.325], [-4.466, 1.15, 2.212], 59],
    ['counter', [0.579, 1.83, -8.19], [-0.617, 1.565, -10.906], 62],
  ]) {
    await page.evaluate(
      ([name, eye, look, fov]) => {
        if (name === 'front' && qa.s.hour > 15) qa.action('KeyT')
        const { x, z, a } = qa.net.sites.dechuan
        const project = ([u, y, v]) => [
          x + Math.cos(a) * u + Math.sin(a) * v,
          y,
          z - Math.sin(a) * u + Math.cos(a) * v,
        ]
        const [x0, , z0] = project(eye)
        Object.assign(qa.s.person, { x: x0, z: z0 })
        qa.cam(project(eye), project(look), fov)
      },
      [name, eye, look, fov],
    )
    await snap(name)
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
