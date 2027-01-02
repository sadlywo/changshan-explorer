import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const { edition, results } = await page.evaluate(() => {
    const { net, drive, s } = qa
    qa.jump(
      net.stops.findIndex((t) => t.name === '红旗街'),
      'walk',
    )
    const before = structuredClone(s.person)
    const results = []
    for (const [lot, slot] of net.fronts) {
      const [x, z, a, w, d, , , road] = lot,
        c = Math.cos(a),
        t = Math.sin(a)
      const local = (u, v) => ({ x: x + u * c + v * t, z: z - u * t + v * c, a })
      const test = (u, v) => drive.clear(local(u, v), 'walk', false)
      const cut = slot === 8 ? Math.min(w, d) * 0.45 : 0
      const side = cut ? (w - cut) / 2 : 0,
        end = (d - cut) / 2,
        origin = local(side, end)
      const yaw = a + (cut ? Math.PI / 4 : 0)
      const p = s.person,
        offset = () => (p.x - origin.x) * Math.sin(yaw) + (p.z - origin.z) * Math.cos(yaw)
      const start = 0.73,
        stop = -Math.min(d * 0.34, 3.1)
      Object.assign(p, {
        x: origin.x + start * Math.sin(yaw),
        z: origin.z + start * Math.cos(yaw),
        a: yaw,
      })
      const steps = Math.round(((start - stop) * 60) / 1.58)
      const outside = !net.indoors(p.x, p.z)
      for (let i = 0; i < steps; i++) drive.tick(1 / 60, 1, 0, false, false)
      const at = offset(),
        inside = net.shopAt(p.x, p.z)?.lot === lot
      const y = net.y(p.x, p.z),
        record = net.recordAt(p.x, p.z)
      qa.action('KeyE')
      const modal = document.querySelector('#dialog.record')
      const card =
        !!record && Object.values(record).every((value) => value && modal?.textContent.includes(value))
      document.querySelector('#dialog button#close')?.click()
      for (let i = 0; i < steps; i++) drive.tick(1 / 60, -1, 0, false, false)
      const back = offset()
      const blocked = !test(-w / 2 + 0.06, 0) && !test(0, -d / 2 + 0.07) && !test(-w / 3, d / 2 - 0.08)
      const ok =
        card &&
        outside &&
        inside &&
        !net.indoors(p.x, p.z) &&
        blocked &&
        Math.abs(at - stop) < 0.044 &&
        Math.abs(back - start) < 0.044 &&
        Math.abs(y - 0.12) < 0.01
      results.push({ road, slot, w, d, at, back, y, outside, inside, blocked, card, record, ok })
    }
    Object.assign(s.person, before)
    return { edition: net.data.edition, results }
  })
  fs.writeFileSync(dir + 'oldshops.json', JSON.stringify(results, null, 2))
  console.log(
    edition,
    results.length,
    results.filter((r) => !r.ok),
  )
  if (!process.env.NO_SCREENSHOTS) {
    const shots = [
      ['studio-room', 0, [0.45, 1.72, 2.76], [0, 1.37, -4.06], 58],
      ['studio-photo', 0, [-3, 1.74, -2.1], [2.86, 1.56, 0.4], 64],
      ['studio-front', 0, [-2, 1.9, 15], [0, 3.8, 3.4], 53],
      ['studio-door', 0, [0.52, 1.72, 7.86], [0, 1.64, 1.5], 61],
      ['corner', 8, [17.3, 2.67, 14.13], [2.1, 7.07, 0.41], 54],
      ['corner-room', 8, [4.4, 1.65, 2.8], [-2.09, 1.63, -1.7], 70],
      ['gable', 5, [2.35, 1.93, 17.3], [0, 4.25, 4.83], 49],
      ['drink', 2, [1.35, 2.4, 16.27], [0, 3.29, 4.94], 49],
      ['meal', 1, [0.32, 1.8, 2.41], [-1.53, 1.16, -2.07], 74],
      ['timber', 6, [2.88, 2.21, 17.17], [0.4, 4.14, 3.98], 51],
      ['street', 0, [-11, 1.88, 10.38], [7, 3.9, 2.16], 57],
    ]
    if (process.env.FULL_SHOPS) {
      const sizes = await page.evaluate(() =>
        [...qa.net.fronts].map(([lot, id]) => [lot[3], lot[4], lot[5], id]),
      )
      for (const [i, [width, depth, height, id]] of sizes.entries()) {
        if (id === 8) {
          const cut = Math.min(width, depth) * 0.45,
            x = (width - cut) / 2,
            z = (depth - cut) / 2
          shots.push(['exterior-' + i, i, [x + 12.5, 3.4, z + 12.5], [x, 7.2, z], 54])
          shots.push(['inside-' + i, i, [x - 0.55, 1.65, z - 0.55], [-2.09, 1.63, -1.7], 70])
          continue
        }
        const top = id === 5 && width < 11 ? 7 : height + 0.68
        shots.push([
          'exterior-' + i,
          i,
          [0, 2.44, depth / 2 + 11.8],
          [0, top * 0.45, depth / 2],
          Math.max(44, Math.min(65, 4.83 * (top + 1.49))),
        ])
        shots.push(['inside-' + i, i, [0.32, 1.72, depth / 2 - 2.27], [-0.73, 1.49, -depth * 0.4], 75])
      }
    }
    shots.push(['studio-night', 0, [-0.47, 1.73, 2.56], [0.1, 1.4, -3.6], 63])
    for (const [name, slot, eye, look, fov] of shots) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
      const ok = await page.evaluate(
        ({ name, slot, eye, look, fov }) => {
          const fronts = [...qa.net.fronts]
          const entry = /^(exterior|inside)-/.test(name)
            ? fronts[slot]
            : fronts.find(([lot, id]) => id === slot && (name !== 'drink' || lot[7] === '红旗街'))
          if (name === 'studio-night' && qa.s.hour < 16) qa.action('KeyT')
          if (!entry) return false
          const [x, z, a] = entry[0]
          const pos = ([u, y, v]) => [
            x + u * Math.cos(a) + v * Math.sin(a),
            y,
            z - u * Math.sin(a) + v * Math.cos(a),
          ]
          qa.cam(pos(eye), pos(look), fov)
          return true
        },
        { name, slot, eye, look, fov },
      )
      if (ok) await snap(name)
    }
  }
  if (edition === 'illustration') {
    assert.equal(results.length, 18)
    assert.equal(new Set(results.map((r) => r.record?.name)).size, 18)
  }
  assert.ok(results.length > 0)
  assert.deepEqual(
    results.filter((r) => !r.ok),
    [],
  )
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
