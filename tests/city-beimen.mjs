import fs from 'node:fs'
import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
const { browser, page: p, snap } = await boot()
try {
  await p.click('#start')
  const rows = await p.evaluate(() => {
    qa.jump(4, 'walk')
    const { s, net, v, drive } = qa
    const { x, z, a } = net.sites.beimen
    function pt(u, w) {
      return {
        x: x + Math.cos(a) * u + Math.sin(a) * w,
        z: z - Math.sin(a) * u + Math.cos(a) * w,
        a: a - (Math.sign(u) * Math.PI) / 2,
      }
    }
    const list = []
    for (const [id, side, w] of [
      ['clinic', -1, 0.02],
      ['craft', -1, -6.64],
      ['tea', -1, -10.46],
      ['books', 1, -1.4],
      ['stage', 1, -8.32],
    ]) {
      drive.stop()
      const start = pt(2.42 * side, w)
      s.person = { ...start }
      for (let i = 0; i < 150; i++) drive.tick(1 / 60, 1, 0, false, false)
      const current = { ...s.person }
      const room = net.recordAt(current.x, current.z)
      const inside = net.indoors(current.x, current.z)
      drive.stop()
      for (let i = 0; i < 146; i++) drive.tick(1 / 60, -1, 0, false, false)
      const end = s.person
      list.push({
        id,
        name: room?.name,
        inside,
        depth: +Math.hypot(start.x - current.x, start.z - current.z).toFixed(2),
        outside: !net.indoors(end.x, end.z),
      })
    }
    drive.stop()
    s.person = pt(6.2, -1.4)
    v.first = true
    return list
  })
  console.log(rows)
  await p.waitForTimeout(380)
  if (await p.evaluate(() => qa.stats().near === 'record')) {
    await p.click('#prompt')
    await snap('record')
    await p.click('#roomCard')
    assert.equal(await p.locator('#paper canvas').count(), 1)
    await snap('picture')
    await p.click('#close')
  }
  const route = await p.evaluate(() => {
    const { net, s, drive } = qa
    const { x, z, a } = net.sites.beimen,
      c = Math.cos(a),
      r = Math.sin(a)
    const pt = (u, v) => ({ x: x + c * u + r * v, z: z - r * u + c * v, a })
    const path = [
      [2.42, -1.4],
      [6.24, -1.4],
      [9.75, -1.4],
      [9.97, -1.4],
      [10.18, -1.4],
      [10.52, -1.4],
      [12.87, -1.4],
      [15.422, -1.4],
      [18.012, -1.4],
      [18.012, -3.46],
      [19.714, -3.46],
      [19.714, -1.4],
    ]
    const points = []
    const go = ([u, v]) => {
      const p = s.person,
        t = pt(u, v)
      p.a = Math.atan2(p.x - t.x, p.z - t.z)
      const n = Math.round((Math.hypot(t.x - p.x, t.z - p.z) * 60) / 1.58)
      for (let j = 0; j < n; j++) drive.tick(1 / 60, 1, 0, false, false)
      const rec = net.recordAt(p.x, p.z)
      points.push({
        u,
        v,
        err: Math.hypot(t.x - p.x, t.z - p.z),
        record: rec?.name,
        y: net.y(p.x, p.z),
        inside: net.indoors(p.x, p.z),
      })
    }
    drive.stop()
    Object.assign(s.person, pt(...path[0]))
    path.slice(1).forEach(go)
    qa.action('KeyE')
    const notice = document.querySelector('#dialog.record')?.textContent?.includes('南孔书屋 · 后堂')
    document.querySelector('#dialog #read')?.click()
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
    path.slice(0, -1).reverse().forEach(go)
    drive.stop()
    const walls = [
      [10.42, -2.43],
      [10.42, -0.38],
      [11.99, -8.32],
      [12.547, -3.372],
      [16.1, -3.372],
      [15.353, 0.426],
      [15.353, -0.241],
      [18.92, -1.4],
      [20.84, 0.51],
      [16.131, -4.86],
      [13.36, 2.02],
    ]
    const holes = walls.filter((loc) => drive.clear(pt(...loc), 'walk', false))
    return { points, holes, notice, chapters }
  })
  fs.writeFileSync(dir + 'north-walk.json', JSON.stringify(route, null, 2))
  console.log(
    'rear route',
    route.points.length,
    'errors',
    route.points.filter((t) => t.err > 0.1).length,
    'walls',
    route.holes,
    'record',
    route.notice,
  )
  await p.evaluate(() => {
    const { s, net, v } = qa
    const { x, z, a } = net.sites.beimen
    Object.assign(s.person, {
      x: x + 12.439 * Math.cos(a) - 1.4 * Math.sin(a),
      z: z - 12.439 * Math.sin(a) - 1.4 * Math.cos(a),
      a: a - Math.PI * 0.5,
    })
    v.first = true
  })
  await p.waitForTimeout(480)
  await snap('rear-walk')
  await p.keyboard.press('e')
  await p.waitForSelector('#dialog.record #read', { timeout: 8000 })
  await snap('rear-evidence')
  await p.click('#read')
  await snap('rear-book')
  await p.click('#close')
  await p.keyboard.press('h')
  for (const [key, eye, target, fov] of [
    ['clinic', [1.7, 1.73, -0.62], [-4.76, 1.89, -3.83], 69],
    ['clinic-photo', [2.635, 1.794, -3.127], [-4.912, 2.144, -4.916], 64],
    ['corner', [-1.426, 1.778, -5.546], [-4.055, 1.822, -8.982], 61],
    ['entry', [0.21, 1.65, 0.1], [-5.4, 2.04, 0.15], 55],
    ['shop', [-5.91, 1.83, -6.694], [-10, 1.42, -4.83], 68],
    ['books', [5.067, 1.841, -2.629], [8.784, 1.64, -0.781], 74],
    ['counter', [4.975, 1.691, -1.528], [7.176, 1.438, 0.161], 67],
    ['books-photo', [4.16, 1.77, -1.578], [10.411, 1.513, 0.989], 62],
    ['steps', [8.224, 1.882, -1.41], [15.374, 2, -1.425], 59],
    ['rear', [11.639, 2.271, -1.466], [19.957, 2.078, -1.331], 68],
    ['craft', [13.16, 2.162, -0.962], [15.289, 1.631, 0.521], 52],
    ['reading', [14.232, 2.16, -1.53], [16.155, 1.522, -3.201], 58],
    ['return', [15.774, 2.231, -1.526], [7.91, 1.656, -1.309], 59],
    ['roof', [28.721, 12.233, 6.18], [15.931, 2.873, -2.43], 55],
    ['stage', [5.153, 1.779, -8.36], [10.584, 1.55, -8.32], 79],
    ['lane', [0.2, 1.74, 1.946], [0.57, 2.872, -6.64], 72],
    ['night', [0.2, 1.74, 1.946], [0.57, 2.872, -6.64], 72],
    ['rear-night', [11.639, 2.271, -1.466], [19.957, 2.078, -1.331], 68],
  ]) {
    await p.evaluate(
      ([key, eye, target, fov]) => {
        if (key === 'night') {
          qa.s.hour = 20
          qa.sync()
        }
        const { x, z, a } = qa.net.sites.beimen
        function pt([u, y, w]) {
          return [x + Math.cos(a) * u + Math.sin(a) * w, y, z - Math.sin(a) * u + Math.cos(a) * w]
        }
        qa.cam(pt(eye), pt(target), fov)
      },
      [key, eye, target, fov],
    )
    await snap(key)
  }
  for (const r of rows) assert.ok(r.inside && r.outside && r.name && r.depth > 3.4, JSON.stringify(r))
  assert.deepEqual(route.holes, [])
  assert.ok(route.notice)
  assert.equal(route.chapters, 3)
  for (const point of route.points) {
    assert.ok(point.err < 0.1, JSON.stringify(point))
    assert.equal(point.inside, point.u > 4.57)
    if (point.u >= 10.5) {
      assert.equal(point.record, '南孔书屋 · 后堂')
      assert.equal(point.y, 0.632)
    }
  }
  const rise = route.points.slice(1, 5).map((r) => r.y)
  assert.ok(rise.every((y, i) => !i || y > rise[i - 1]))
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
