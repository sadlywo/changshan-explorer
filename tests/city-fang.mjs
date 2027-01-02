import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  const checks = await page.evaluate(() => {
    const { s, net, drive, v } = qa
    const i = net.stops.findIndex((t) => t.name === '方文彬故居')
    if (i < 0) throw Error('Missing Fang stop')
    qa.jump(i, 'walk')
    const { x, z, a } = net.sites.heritage,
      c = Math.cos(a),
      k = Math.sin(a)
    const local = (u, v) => ({ x: x + c * u + k * v, z: z - k * u + c * v, a })
    const clear = (u, v) => drive.clear(local(u, v), 'walk', false)
    const results = []
    const move = (du, dv) => {
      const q = s.person
      const dx = q.x - x,
        dz = q.z - z
      const uu = dx * c - dz * k,
        vv = dx * k + dz * c
      const target = local(du, dv)
      const length = Math.hypot(uu - du, vv - dv)
      drive.stop()
      q.a = a + Math.atan2(uu - du, vv - dv)
      for (let j = 0; j < Math.round((length * 60) / 1.58); j++) drive.tick(1 / 60, 1, 0, false, false)
      drive.stop()
      const err = Math.hypot(q.x - target.x, q.z - target.z)
      const rec = net.recordAt(q.x, q.z)
      let card = false
      if (rec) {
        qa.action('KeyE')
        const m = document.querySelector('#dialog.record')
        card = !!m?.textContent.includes(rec.name)
        document.querySelector('#dialog #close')?.click()
      }
      results.push({
        du,
        dv,
        err: +err.toFixed(3),
        y: net.y(q.x, q.z),
        indoor: net.indoors(q.x, q.z),
        card,
        name: rec?.name,
      })
    }
    const at = (u, v) => {
      drive.stop()
      Object.assign(s.person, local(u, v))
    }
    // Enter at the east steps, walk to the stove, leave by the south gate.
    at(0, 13)
    for (const p of [
      [0, 4.39],
      [7.45, 4.39],
      [8.1, 5.71],
      [7.45, 4.39],
      [-6.22, 4.39],
      [-11.42, 4.39],
    ])
      move(...p)
    // Walk back from the alley to the rear quarters, use both sides of the tea table.
    for (const p of [
      [0, 4.39],
      [0, 0.01],
      [0, -5.06],
      [1.94, -5.06],
      [1.94, -8.71],
      [-1.94, -8.71],
      [-1.94, -5.06],
      [0, -5.06],
      [0, 4.39],
      [0, 13.05],
    ])
      move(...p)
    const walls = [
      [6.5, 1.67],
      [8.06, 2.4],
      [10, 5.384],
      [7.4, 7.14],
      [9.73, 7.76],
      [0, -9.93],
      [-4.55, -9.61],
      [-5.2, 3.32],
      [-8.43, 5.45],
      [0, -7.14],
    ]
    const leaked = walls.filter(([u, v]) => clear(u, v))
    at(7.198, 5.641)
    v.first = true
    return { edition: net.data.edition, results, leaked }
  })
  fs.writeFileSync(dir + 'passages.json', JSON.stringify(checks, null, 2))
  console.log(
    checks.edition,
    checks.results.map((t) => t.err),
    checks.leaked,
  )
  await page.waitForTimeout(220)
  if (await page.evaluate(() => qa.stats().near === 'record')) {
    await page.click('#prompt')
    await snap('card')
    await page.click('#roomCard')
    assert.equal(await page.locator('#paper canvas').count(), 1)
    await snap('postcard')
    await page.click('#close')
  }
  await page.keyboard.press('h')
  const shots = [
    ['facade', [0, 1.86, 19.85], [0, 3.2, 10.51], 44],
    ['entry', [0, 1.79, 18.214], [0, 3.43, 10.51], 49],
    ['courtyard', [0.11, 1.83, 5.939], [0.1, 2.19, -2.297], 66],
    ['north', [-1.414, 1.76, 4.42], [5.5, 1.76, 4.368], 67],
    ['stove', [6.076, 1.769, 5.419], [8.64, 1.399, 2.501], 68],
    ['steamer', [7.384, 1.552, 4.743], [8.728, 1.227, 2.383], 55],
    ['bench', [6.29, 1.718, 3.746], [8.752, 1.366, 7.341], 67],
    ['passage', [1.98, 1.688, 4.519], [-6, 1.489, 4.349], 65],
    ['exit', [-12.975, 1.79, 6.14], [-10, 1.721, 4.14], 63],
    ['rear', [0.176, 1.68, -3.881], [0.24, 1.515, -9.072], 72],
    ['study', [2.143, 1.766, -7.67], [-0.638, 1.488, -10.394], 71],
    ['desk', [-1.57, 1.705, -8.175], [0.28, 1.35, -10.351], 66],
    ['reverse', [-1.76, 1.715, -9.25], [-2.159, 1.487, -5.359], 67],
    ['night', [6.174, 1.758, 4.454], [8.875, 1.294, 6.428], 74],
  ]
  for (const [name, eye, target, fov] of shots) {
    await page.evaluate(
      ([name, eye, target, fov]) => {
        if (name === 'night' && qa.s.hour < 17) qa.action('KeyT')
        const { x, z, a } = qa.net.sites.heritage
        const place = ([u, y, v]) => [
          x + Math.cos(a) * u + Math.sin(a) * v,
          y,
          z - Math.sin(a) * u + Math.cos(a) * v,
        ]
        const [px, , pz] = place(eye)
        Object.assign(qa.s.person, { x: px, z: pz })
        qa.cam(place(eye), place(target), fov)
      },
      [name, eye, target, fov],
    )
    await snap(name)
  }
  assert.deepEqual(checks.leaked, [])
  assert.deepEqual(
    checks.results.filter((t) => t.err > 0.05 || (t.name && !t.card)),
    [],
  )
  assert.deepEqual(
    checks.results.map((t) => t.indoor),
    [
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      false,
      false,
    ],
  )
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
