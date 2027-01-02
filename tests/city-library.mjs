import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  await page.evaluate(() => qa.jump(qa.net.extraStops.get('library'), 'walk'))
  const wing = (u, y, t) => [-(u + t) * Math.SQRT1_2, y, -7 + (u - t) * Math.SQRT1_2]
  const result = await page.evaluate(() => {
    const { net, s, drive } = qa
    const { x, z, a } = net.sites.library,
      c = Math.cos(a),
      r = Math.sin(a)
    const world = (u, v) => ({ x: x + c * u + r * v, z: z - r * u + c * v, a })
    const wing = (u, t) => [-(u + t) * Math.SQRT1_2, -7 + (u - t) * Math.SQRT1_2]
    const p = s.person,
      local = () => [(p.x - x) * c - (p.z - z) * r, (p.z - z) * c + (p.x - x) * r]
    const route = [
      [0, 6.1],
      [0, 2.26],
      [0, -3.1],
      [0.688, -6.52],
      [0, -12.8],
      [0, -8.69],
      [-4.21, -8.69],
      wing(5.12, 4.915),
      wing(11.565, 4.915),
      wing(16.62, 4.915),
      wing(22.53, 4.915),
    ]
    Object.assign(p, world(...route[0]))
    const rows = []
    const go = ([u, v], take) => {
      const [u0, v0] = local()
      p.a = a + Math.atan2(u0 - u, v0 - v)
      const n = Math.round((Math.hypot(u0 - u, v0 - v) * 60) / 1.58)
      for (let i = 0; i < n; i++) drive.tick(1 / 60, 1, 0, false, false)
      const [u1, v1] = local()
      const record = net.recordAt(p.x, p.z)
      let read = false,
        photo = false
      if (take) {
        qa.action('KeyE')
        const modal = document.querySelector('#dialog.record')
        read =
          !!record &&
          Object.values(record).every((field) => field && modal?.textContent.includes(field))
        document.querySelector('#dialog #roomCard')?.click()
        photo = !!document.querySelector('#dialog.postcard #paper canvas')
        document.querySelector('#dialog button#close')?.click()
      }
      rows.push({
        u: u1,
        v: v1,
        err: Math.hypot(u1 - u, v1 - v),
        take,
        read,
        photo,
        height: net.y(p.x, p.z),
        inside: net.indoors(p.x, p.z),
      })
    }
    route.slice(1).forEach((point, i) => go(point, [0, 2, 3, 8].includes(i)))
    route
      .slice(0, -1)
      .reverse()
      .forEach((point) => go(point, false))
    const walls = [
      [-2.937, 0.286],
      [3.9, 2.66],
      [2.5, -1],
      [-1.567, -1.71],
      [0, -16.812],
      [2.49, -6.66],
      [3.296, -7.041],
      [-2.94, -14.82],
      [-4.307, -6.352],
      wing(13.24, 6.661),
      wing(14.125, 9.087),
      wing(10.182, 2.465),
      wing(14.817, 1.483),
      wing(15, 0.104),
      wing(23.46, 4.8),
      wing(12, 9.516),
    ]
    return { rows, holes: walls.filter((point) => drive.clear(world(...point), 'walk', false)) }
  })
  fs.writeFileSync(dir + 'library-walk.json', JSON.stringify(result, null, 2))
  const { rows, holes } = result
  console.log(
    'missed',
    rows.filter((r) => r.err > 0.051).slice(0, 2),
    'walls',
    holes,
    'cards',
    rows.filter((r) => r.take).map((r) => [r.read, r.photo]),
  )
  const shots = [
    ['street', [-3.5, 2.46, 42.3], [0, 12, -1.68], 54],
    ['approach', [-5.1, 1.88, 26.3], [0, 10.83, 0.07], 65],
    ['porch', [1.72, 1.79, 9.794], [-0.79, 2.33, -1.1], 58],
    ['entry', [0.41, 1.76, 2.18], [0.1, 1.844, -6.37], 62],
    ['lobby', [0.13, 1.76, -2.88], [0.38, 1.68, -13.37], 67],
    ['help', [0.464, 1.77, -6.724], [3.277, 1.442, -7.054], 52],
    ['loan', [-1.062, 1.771, -3.185], [2.633, 1.431, -7.61], 62],
    ['exhibit', [0.26, 1.81, -9.47], [0.44, 1.86, -16.526], 61],
    ['reading', wing(7.135, 1.844, 4.615), wing(18.215, 1.579, 3.887), 66],
    ['shelves', wing(18.478, 1.811, 4.723), wing(13.971, 1.537, 7.17), 65],
    ['seats', wing(19.054, 1.878, 4.471), wing(15.91, 1.148, 2.327), 61],
    ['return', [0.416, 1.762, -6.735], [0, 1.82, 5.421], 62],
    ['night', wing(12.5, 1.798, 4.682), wing(20.44, 1.572, 3.016), 66],
  ]
  if (!process.env.NO_SCREENSHOTS)
    for (const [name, eye, target, fov] of shots) {
      if (process.env.BASELINE && !['street', 'approach', 'porch', 'entry'].includes(name)) continue
      await page.evaluate(
        ({ name, eye, target, fov }) => {
          const { x, z, a } = qa.net.sites.library,
            co = Math.cos(a),
            si = Math.sin(a)
          const world = ([u, y, v]) => [x + u * co + v * si, y, z - u * si + v * co]
          if (name === 'night') qa.action('KeyT')
          qa.cam(world(eye), world(target), fov)
        },
        { name, eye, target, fov },
      )
      await snap(name)
    }
  assert.deepEqual(holes, [])
  assert.ok(rows.every((r) => r.err < 0.051))
  assert.ok(rows[0].photo && rows.slice(1).every((r) => !r.take || (r.read && r.photo)))
  assert.ok(rows.slice(0, -1).every((r) => r.inside) && !rows.at(-1).inside)
  assert.equal(rows[3].height, 0.178)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
