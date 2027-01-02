import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const result = await page.evaluate(() => {
    const { net, drive, s } = qa
    qa.jump(net.extraStops.get('cheng'), 'walk')
    const { x, z, a } = net.sites.cheng,
      c = Math.cos(a),
      t = Math.sin(a)
    const pos = (u, v) => ({ x: x + c * u + t * v, z: z - t * u + c * v, a })
    const p = s.person,
      v = () => t * (p.x - x) + c * (p.z - z)
    const check = (u, v) => drive.clear(pos(u, v), 'walk', false)
    const blocked = [
      [1.399, 16.938],
      [-2.807, 8.567],
      [2.762, 5.807],
      [-3.19, 0],
      [3.19, 0],
      [2.796, -8.492],
      [-2.779, -5.756],
      [0, -17.136],
      [1.484, -15.587],
      [-1.484, -15.587],
      [0, -15.112],
      [-4.453, -15.513],
      [-4.366, -14.443],
      [4.482, -17.29],
      [4.513, -13.992],
      [0, -17.94],
      [-6.955, -11],
      [6.955, -11],
      [3.5, -10.86],
    ]
    const pass = [
      [0, 14],
      [1.87, 8],
      [-1.82, 0],
      [1.84, -7],
      [0, -13.85],
      [-4.1, -12],
      [4, -12],
      [-6.295, -16],
      [6.26, -15],
    ]
    for (const side of [-1, 1]) {
      // Both side bays are reachable from the open centre of the rear hall.
      for (let i = 0; i <= 30; i++) pass.push([side * i * 0.207, -12.2])
      for (let i = 0; i <= 16; i++) pass.push([side * 6.26, -12.2 - i * 0.243])
    }
    const badWalls = blocked.filter((point) => check(...point)),
      badPath = pass.filter((point) => !check(...point))
    const start = 18.91,
      stop = -13.837,
      table = -15.112
    const steps = Math.round(((start - stop) * 60) / 1.58)
    const observations = []
    const walk = (n, axis) => {
      for (let i = 0; i < n; i++) drive.tick(1 / 60, axis, 0, false, false)
    }
    Object.assign(p, pos(0, start))
    let last = 0
    for (const target of [14.5, 7, 0, -7, stop]) {
      const current = Math.round(((start - target) * 60) / 1.58)
      walk(current - last, 1)
      last = current
      const rec = net.recordAt(p.x, p.z)
      let card = false,
        postcard = false
      if (rec) {
        qa.action('KeyE')
        const modal = document.querySelector('#dialog.record')
        card = Object.values(rec).every((field) => field && modal?.textContent.includes(field))
        if (target === stop) document.querySelector('#dialog #roomCard')?.click()
      } else qa.action('KeyE')
      postcard = !!document.querySelector('#dialog.postcard #paper canvas')
      document.querySelector('#dialog button#close')?.click()
      observations.push({
        target,
        actual: v(),
        indoor: net.indoors(p.x, p.z),
        height: net.y(p.x, p.z),
        name: rec?.name,
        card,
        postcard,
      })
    }
    walk(steps, -1)
    const out = v()
    Object.assign(p, pos(0, stop))
    walk(115, 1)
    return { observations, badPath, badWalls, start, out, halt: v() - table }
  })
  console.log(result)
  fs.writeFileSync(dir + 'cheng-walk.json', JSON.stringify(result, null, 2))
  const views = [
    ['roof', [0, 53.2, 0.16], [0, 0.19, 0], 49],
    ['lane', [0, 1.745, 17.873], [0, 1.717, 8.451], 62],
    ['court', [1, 1.804, 9.492], [0, 3.048, 1], 62],
    ['middle', [0, 1.744, 3.13], [0, 1.727, -3.5], 73],
    ['beam', [-0.171, 1.866, 2.072], [-3.172, 1.58, 0.02], 56],
    ['lime', [0.292, 1.865, -1.715], [3.111, 1.624, 0.02], 56],
    ['rear', [0, 1.782, -4.421], [0, 3.324, -10.985], 64],
    ['hall', [0, 1.749, -10.59], [0, 1.524, -17.41], 63],
    ['tea', [-1.863, 1.77, -12.483], [0.713, 1.5, -16.653], 59],
    ['desk', [-2.741, 1.869, -12.151], [-4.497, 1.462, -15.515], 61],
    ['out', [1.449, 1.86, -14.148], [0, 1.89, -3.941], 61],
    ['dusk', [1.152, 1.742, -11.973], [-0.331, 1.567, -16.377], 63],
  ]
  if (!process.env.NO_SCREENSHOTS)
    for (const [name, eye, target, fov] of views) {
      await page.evaluate(
        ({ name, eye, target, fov }) => {
          const { x, z, a } = qa.net.sites.cheng,
            c = Math.cos(a),
            t = Math.sin(a)
          const world = ([u, h, v]) => [x + c * u + t * v, h, z - t * u + c * v]
          if (name === 'dusk') qa.action('KeyT')
          qa.cam(world(eye), world(target), fov)
        },
        { name, eye, target, fov },
      )
      await snap(name)
    }
  const { observations, badPath, badWalls, out, start, halt } = result
  assert.deepEqual(badPath, [])
  assert.deepEqual(badWalls, [])
  assert.ok(observations.every((o) => Math.abs(o.target - o.actual) < 0.044))
  assert.deepEqual(
    observations.map((o) => o.indoor),
    [true, false, true, false, true],
  )
  assert.deepEqual(
    observations.map((o) => o.height),
    [0.133, 0.133, 0.205, 0.133, 0.227],
  )
  assert.deepEqual(
    observations.map((o) => o.card),
    [true, false, true, true, true],
  )
  assert.deepEqual(
    observations.map((o) => o.postcard),
    [false, true, false, false, true],
  )
  assert.ok(Math.abs(out - start) < 0.044 && halt > 0.416 && halt < 0.86)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
