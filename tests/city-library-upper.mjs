import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  await page.evaluate(() => qa.jump(qa.net.extraStops.get('library'), 'walk'))
  const result = await page.evaluate(() => {
    const { net, s, drive } = qa,
      { x, z, a } = net.sites.library,
      q = Math.SQRT1_2,
      c = Math.cos(a),
      r = Math.sin(a)
    const world = ([u, v]) => ({ x: x + u * c + v * r, z: z - u * r + v * c, a })
    const wing = (u, t) => [(u + t) * q, -7 + (u - t) * q]
    const path = [
      [0, 6.151],
      [0, 1.139],
      [0, -3.998],
      [4.024, -4.028],
      wing(5.651, 1.043),
      wing(9.822, 1.043),
      wing(17.469, 1.043),
      wing(22.297, 1.043),
      wing(22.297, 2.762),
      wing(22.297, 4.536),
      wing(22.297, 6.667),
      wing(22.297, 8.356),
      wing(20.721, 8.356),
      wing(20.721, 7.711),
      wing(16.978, 7.711),
      wing(16.978, 3.051),
      wing(11.898, 3.051),
      wing(7.299, 3.051),
      wing(7.657, 5.596),
    ]
    const p = s.person
    drive.stop()
    Object.assign(p, world(path[0]))
    const steps = [],
      ys = []
    const go = (index, reverse = false) => {
      const t = world(path[index])
      p.a = Math.atan2(p.x - t.x, p.z - t.z)
      const n = Math.round((Math.hypot(p.x - t.x, p.z - t.z) * 60) / 1.58)
      for (let i = 0; i < n; i++) {
        drive.tick(1 / 60, 1, 0, false, false)
        if ((!reverse && index >= 8 && index <= 11) || (reverse && index <= 10 && index >= 7))
          ys.push(net.y(p.x, p.z))
      }
      const at = net.recordAt(p.x, p.z)
      steps.push({
        index,
        reverse,
        err: Math.hypot(p.x - t.x, p.z - t.z),
        y: net.y(p.x, p.z),
        name: at?.name,
        inside: net.indoors(p.x, p.z),
      })
    }
    for (let i = 1; i < path.length; i++) go(i)
    drive.stop()
    qa.action('KeyE')
    const record = document.querySelector('#dialog.record')?.textContent.includes('二楼阅览室')
    document.querySelector('#read')?.click()
    let chapters = 0
    for (let i = 1; i <= 3; i++) {
      if (
        document.querySelector('#dialog.booklet #leaf') &&
        document.querySelector('#dialog header').textContent.includes(i + ' / 3')
      )
        chapters++
      document.querySelector('#dialog #next')?.click()
    }
    document.querySelector('#dialog button#close')?.click()
    qa.action('KeyE')
    document.querySelector('#dialog #roomCard')?.click()
    const photo = !!document.querySelector('#dialog.postcard #paper canvas')
    document.querySelector('#dialog button#close')?.click()
    for (let i = path.length - 2; i >= 0; i--) go(i, true)
    drive.stop()
    const walls = [
      [6.131, 6.291],
      [6.5, 5.677],
      [9.131, 2.108],
      [10.132, 5.625],
      [15.449, 4.684],
      [18.841, 5.576],
      [18.84, 6.661],
      [19.119, 9.036],
      [12.249, 0.107],
      [21.28, 1.654],
      [21.28, 3.738],
      [21.28, 7.714],
      [23.491, 4.821],
      [22.827, 9.523],
    ]
    const holes = walls.filter((loc) => drive.clear(world(wing(...loc)), 'walk', false))
    // Check across the width of both flights and each rail, including
    // off-axis approaches that could cause a sudden floor-height change.
    let pairs = 0,
      maxAdjacent = 0
    const scan = []
    for (let i = 0; i <= 186; i++) {
      const row = []
      for (let j = 0; j <= 101; j++) {
        const at = world(wing(5.4 + 0.1 * i, -0.2 + 0.1 * j))
        if (!drive.clear(at, 'walk', false)) continue
        const value = net.y(at.x, at.z)
        row[j] = value
        for (const other of [scan[i - 1]?.[j], row[j - 1]])
          if (other !== undefined) {
            maxAdjacent = Math.max(maxAdjacent, Math.abs(value - other))
            pairs++
          }
      }
      scan.push(row)
    }
    return {
      pairs,
      maxAdjacent,
      steps,
      holes,
      record,
      chapters,
      photo,
      maxChange: Math.max(...ys.slice(1).map((v, i) => Math.abs(v - ys[i]))),
    }
  })
  fs.writeFileSync(dir + 'library-upper.json', JSON.stringify(result, null, 2))
  const { steps, holes, record, chapters, photo, maxChange } = result
  console.log({
    failed: steps.filter((k) => k.err > 0.052).slice(0, 4),
    holes,
    record,
    chapters,
    photo,
    maxChange,
    pairs: result.pairs,
    maxAdjacent: result.maxAdjacent,
  })
  if (!process.env.NO_SCREENSHOTS) {
    // Start at the foot of the stairs once, then let real W/S events drive
    // the full climb and descent. The path above also checks each turn in 1/60 s ticks.
    await page.evaluate(() => {
      const { s, v, net, drive } = qa,
        { x, z, a } = net.sites.library,
        c = Math.cos(a),
        r = Math.sin(a)
      const b = 23.28 * Math.SQRT1_2,
        d = -7 + 21.28 * Math.SQRT1_2
      drive.stop()
      Object.assign(s.person, { x: x + b * c + d * r, z: z - b * r + d * c, a: a - Math.PI * 0.25 })
      v.first = true
      v.pitch = 0.137
    })
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(() => qa.net.y(qa.s.person.x, qa.s.person.z) > 2.306, null, {
        timeout: 11000,
      })
      await snap('play-rise')
      await page.waitForFunction(() => qa.net.y(qa.s.person.x, qa.s.person.z) === 4.5, null, {
        timeout: 11000,
      })
    } finally {
      await page.keyboard.up('w')
    }
    await page.evaluate(() => {
      qa.s.person.a = qa.net.sites.library.a + Math.PI * 0.25
      qa.v.pitch = -0.078
    })
    await page.waitForTimeout(280)
    await snap('play-arrive')
    await page.keyboard.press('e')
    await page.waitForSelector('#dialog.record #read', { timeout: 7000 })
    await snap('play-evidence')
    await page.click('#read')
    await page.click('#next')
    await page.click('#next')
    await snap('play-read')
    await page.click('#close')
    await page.evaluate(() => {
      qa.s.person.a = qa.net.sites.library.a - Math.PI * 0.25
      qa.v.pitch = -0.19
    })
    await page.keyboard.down('s')
    try {
      await page.waitForFunction(() => qa.net.y(qa.s.person.x, qa.s.person.z) < 0.18, null, {
        timeout: 14000,
      })
    } finally {
      await page.keyboard.up('s')
    }
    const point = (u, y, t) => [
      Math.sign(u) * (Math.abs(u) + t) * Math.SQRT1_2,
      y,
      -7 + (Math.abs(u) - t) * Math.SQRT1_2,
    ]
    const shots = [
      ['street', [2.894, 2.366, 42.8], [0, 10.492, -1.842], 54],
      ['side', [37.025, 5.218, 8.839], [15.373, 10.275, 0.646], 64],
      ['foyer', [-0.521, 1.753, -1.764], [4.621, 2.074, -4.083], 67],
      ['turn', [1.641, 1.818, -4.776], [6.316, 2.214, -3.456], 72],
      ['corridor', point(6.953, 1.82, 0.996), point(16.111, 2.24, 1.355), 67],
      ['low', point(19.647, 1.812, 0.903), point(22.336, 2.654, 2.105), 69],
      ['rise', point(22.386, 1.812, 0.662), point(22.418, 4.78, 6.574), 69],
      ['half', point(22.319, 3.986, 4.457), point(22.298, 5.742, 8.779), 66],
      ['stairwell', point(22.361, 3.986, 4.543), point(25.284, 3.245, 3.369), 66],
      ['down', point(22.412, 6.113, 8.694), point(22.016, 3.227, 3.477), 64],
      ['landing', point(22.359, 6.113, 8.568), point(13.439, 5.93, 5.253), 68],
      ['room', point(20.899, 6.097, 7.569), point(10.479, 5.768, 4.872), 66],
      ['wide', point(7.161, 6.107, 3.337), point(15.414, 5.911, 5.774), 67],
      ['seats', point(12.593, 6.163, 3.551), point(14.826, 5.366, 5.651), 62],
      ['children', point(17.189, 6.119, 3.417), point(18.892, 5.424, 5.77), 63],
      ['magazines', point(8.216, 6.116, 3.99), point(6.721, 5.817, 5.569), 68],
      ['window', point(10.673, 6.126, 2.768), point(11.894, 4.236, -6.557), 57],
      ['gallery', point(18.242, 6.14, 3.051), point(9.723, 5.684, 1.914), 61],
      ['lower', point(-11.487, 1.815, 4.169), point(-9.524, 1.746, 8.425), 63],
      ['plant', point(-15.704, 1.63, 0.744), point(-15.621, 1.365, 3.126), 56],
      ['shelf', point(-19.151, 1.752, 7.733), point(-14.894, 1.592, 9.07), 65],
      ['night', point(16.81, 6.117, 3.091), point(10.679, 5.513, 4.384), 67],
    ]
    await page.keyboard.press('h')
    for (const [id, eye, target, fov] of shots) {
      await page.evaluate(
        ([id, eye, target, fov]) => {
          if (id === 'night') {
            qa.s.hour = 20
            qa.sync()
          }
          const { x, z, a } = qa.net.sites.library,
            c = Math.cos(a),
            r = Math.sin(a)
          function world([u, y, v]) {
            return [x + u * c + v * r, y, z - u * r + v * c]
          }
          qa.cam(world(eye), world(target), fov)
        },
        [id, eye, target, fov],
      )
      await snap(id)
    }
  }
  assert.ok(steps.every((k) => k.err < 0.052))
  assert.ok(steps.every((k) => k.inside === (k.index !== 0)))
  assert.ok(steps.every((k) => k.index < 11 || k.y === 4.5))
  assert.ok(Math.abs(steps[8].y - 2.339) < 0.01)
  assert.ok(maxChange < 0.026)
  assert.ok(result.pairs > 1000 && result.maxAdjacent < 0.09)
  assert.deepEqual(holes, [])
  assert.ok(record && photo)
  assert.equal(chapters, 3)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
