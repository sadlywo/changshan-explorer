import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  await page.evaluate(() => {
    qa.jump(
      qa.net.stops.findIndex((t) => t.name === '红旗街'),
      'walk',
    )
  })
  const route = await page.evaluate(() => {
    const { drive, net, s } = qa
    const lot = [...net.fronts].find(([, k]) => k === 8)[0]
    const [x, z, a, w, d, h] = lot
    const c = Math.cos(a),
      t = Math.sin(a)
    const local = (u, v) => ({ x: x + c * u + t * v, z: z - t * u + c * v, a })
    const p = s.person
    const pos = () => [(p.x - x) * c - (p.z - z) * t, (p.z - z) * c + (p.x - x) * t]
    const points = [
      [5.716, 4.016],
      [3.915, 2.215],
      [-0.694, 2.215],
      [-0.694, 4.72],
      [-6.476, 4.72],
      [-6.476, 0.55],
      [-6.476, -3.956],
      [-2.661, -3.956],
      [3.149, -3.956],
      [6.717, -3.956],
    ]
    const rows = []
    let biggest = 0
    function walk([u, v], take = false) {
      const [u0, v0] = pos()
      p.a = a + Math.atan2(u0 - u, v0 - v)
      const n = Math.round((Math.hypot(u0 - u, v0 - v) * 60) / 1.58)
      for (let i = 0; i < n; i++) {
        const y = net.y(p.x, p.z)
        drive.tick(1 / 60, 1, 0, false, false)
        biggest = Math.max(biggest, Math.abs(net.y(p.x, p.z) - y))
      }
      const [u1, v1] = pos()
      const record = net.recordAt(p.x, p.z)
      let card = false,
        postcard = false
      if (take) {
        qa.action('KeyE')
        const modal = document.querySelector('#dialog.record')
        card =
          !!record &&
          Object.values(record).every((field) => field && modal?.textContent.includes(field))
        document.querySelector('#dialog #roomCard')?.click()
        postcard = !!document.querySelector('#dialog.postcard #paper canvas')
        document.querySelector('#dialog button#close')?.click()
      }
      rows.push({
        u: u1,
        v: v1,
        y: net.y(p.x, p.z),
        indoor: net.indoors(p.x, p.z),
        name: record?.name,
        take,
        card,
        postcard,
        err: Math.hypot(u1 - u, v1 - v),
      })
    }
    Object.assign(p, local(...points[0]))
    for (let i = 1; i < points.length; i++) walk(points[i], [1, 5, 7, 8].includes(i))
    for (let i = points.length - 2; i >= 0; i--) walk(points[i])
    const obstacles = [
      [w / 2, -4.19],
      [-w * 0.5, -3],
      [-5.38, -1],
      [-5.38, 2.65],
      [1, -2.68],
      [-2.38, -5.526],
      [3.461, -5.559],
      [3.258, -0.705],
      [-3.298, 0.0],
      [-3.298, 2.82],
    ]
    const holes = obstacles.filter(([u, v]) => drive.clear(local(u, v), 'walk', false))
    return { holes, rows, biggest, h }
  })
  fs.writeFileSync(dir + 'dept-walk.json', JSON.stringify(route, null, 2))
  console.log(
    'walked',
    route.rows.length,
    'missed',
    route.rows.filter((r) => r.err > 0.051).slice(0, 2),
    'holes',
    route.holes,
    'biggest step',
    route.biggest,
  )
  if (!process.env.NO_SCREENSHOTS)
    for (const [name, u, v, angle, first, pitch] of [
      ['play-entry', 1.924, 2.216, 1.45, false, 0],
      ['play-up', -6.476, 0.771, 0, false, 0],
      ['play-up-eye', -6.476, 0.771, 0, true, 0.194],
      ['play-down', -6.476, -2.347, Math.PI, false, -0.25],
      ['play-clock', 2.884, -4.111, -1.25, false, 0],
      ['play-window', 6.585, -4.141, -1.371, true, -0.184],
    ]) {
      await page.evaluate(
        ({ u, v, angle, first, pitch }) => {
          const [x, z, a] = [...qa.net.fronts].find(([l, k]) => k === 8)[0],
            c = Math.cos(a),
            t = Math.sin(a)
          Object.assign(qa.s.person, { x: x + u * c + v * t, z: z - t * u + c * v, a: a + angle })
          Object.assign(qa.v, { first, pitch, look: 0 })
        },
        { u, v, angle, first, pitch },
      )
      await page.waitForTimeout(530)
      await snap(name)
    }
  const views = [
    ['street', [22.87, 1.875, 16.16], [3.173, 7.585, 1.989], 45],
    ['corner', [16.942, 2, 15.242], [4.994, 7.034, 3.318], 57],
    ['wing', [21.596, 2.204, 2.191], [6.893, 7.876, -1.28], 62],
    ['shop', [6.983, 1.776, 5.283], [2.264, 1.738, 0.934], 62],
    ['first', [3.757, 1.746, 2.029], [-3.882, 1.885, 0.415], 68],
    ['stair', [-6.4, 1.773, 5.413], [-6.397, 4.591, -0.48], 70],
    ['landing', [-6.566, 6.182, -3.866], [2.646, 6.11, -4.727], 68],
    ['cloth', [-3.921, 6.268, -3.226], [-0.977, 5.881, -5.436], 67],
    ['time', [1.753, 6.199, -3.449], [4.998, 5.976, -5.455], 62],
    ['view', [6.098, 6.208, -4.818], [11.816, 5.207, -2.171], 67],
    ['return', [-6.591, 6.188, -4.088], [-6.535, 2.683, 1.784], 71],
    ['night', [16.933, 2.026, 16.151], [5, 7.544, 3.336], 58],
  ]
  if (!process.env.NO_SCREENSHOTS)
    for (const [name, eye, target, fov] of views) {
      await page.evaluate(
        ({ name, eye, target, fov }) => {
          const [x, z, a] = [...qa.net.fronts].find(([l, k]) => k === 8)[0],
            c = Math.cos(a),
            t = Math.sin(a)
          const world = ([u, h, v]) => [x + c * u + t * v, h, z - t * u + c * v]
          if (name === 'night') qa.action('KeyT')
          qa.cam(world(eye), world(target), fov)
        },
        { name, eye, target, fov },
      )
      await snap(name)
    }
  const { holes, rows, biggest, h } = route
  assert.deepEqual(holes, [])
  assert.ok(rows.every((r) => r.err < 0.051))
  assert.ok(rows.every((r) => !r.take || (r.card && r.postcard)))
  assert.ok(rows.slice(0, -1).every((r) => r.indoor) && !rows.at(-1).indoor)
  assert.equal(rows[0].y, 0.12)
  assert.equal(rows[8].y, h * 0.29 + 0.192)
  assert.ok(biggest < 0.065)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
