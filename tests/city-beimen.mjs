import { boot, issues } from './edge.mjs'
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
  await p.keyboard.press('h')
  for (const [key, eye, target, fov] of [
    ['clinic', [1.7, 1.73, -0.62], [-4.76, 1.89, -3.83], 69],
    ['entry', [0.21, 1.65, 0.1], [-5.4, 2.04, 0.15], 55],
    ['shop', [-5.91, 1.83, -6.694], [-10, 1.42, -4.83], 68],
    ['books', [5.067, 1.841, -2.629], [8.784, 1.64, -0.781], 74],
    ['stage', [5.153, 1.779, -8.36], [10.584, 1.55, -8.32], 79],
    ['lane', [0.2, 1.74, 1.946], [0.57, 2.872, -6.64], 72],
    ['night', [0.2, 1.74, 1.946], [0.57, 2.872, -6.64], 72],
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
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
