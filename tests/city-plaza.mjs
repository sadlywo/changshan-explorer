import { boot, issues, dir } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const mobile = process.env.MOBILE === '1'
const { page, browser, snap } = await boot(mobile)
const tap = (s) => (mobile ? page.tap(s) : page.click(s))
const shot = async (key) => {
  if (!process.env.NO_SCREENSHOTS) await snap(key)
}
const report = []
const move = async (targets, floor = 1) => {
  const legs = await page.evaluate((targets) => {
    const { net, drive, s, v } = qa,
      { x, z, a } = net.sites.mall,
      c = Math.cos(a),
      r = Math.sin(a)
    const p = s.person
    const out = []
    for (const [u, t] of targets) {
      const tx = x + c * u + r * t,
        tz = z - r * u + c * t
      const n = Math.round((60 * Math.hypot(p.x - tx, p.z - tz)) / 1.58)
      p.a = Math.atan2(p.x - tx, p.z - tz)
      for (let j = 0; j < n; j++) drive.tick(1 / 60, 1, 0, false, false)
      out.push({
        u,
        t,
        err: Math.hypot(p.x - tx, p.z - tz),
        x: (p.x - x) * c - (p.z - z) * r,
        z: (p.x - x) * r + (p.z - z) * c,
        level: net.hotel.level,
        height: net.y(p.x, p.z),
        room: net.recordAt(p.x, p.z)?.name,
        covered: net.indoors(p.x, p.z),
      })
    }
    p.a = targets.at(-1)[1] < -3 ? a : a + Math.PI / 2
    drive.stop()
    qa.sync()
    return out
  }, targets)
  report.push(...legs)
  const bad = legs.find(
    (l) =>
      l.err > 0.028 ||
      l.level !== floor ||
      (floor && (!l.covered || !l.room || Math.abs(l.height - (floor === 18 ? 45.945 : 0.234)) > 0.01)),
  )
  assert.ok(!bad, JSON.stringify(bad))
  console.log('walk', floor, legs.at(-1).room, Math.max(...legs.map((l) => l.err)))
}
async function collision(list) {
  const flags = await page.evaluate((coords) => {
    const { x, z, a } = qa.net.sites.mall,
      c = Math.cos(a),
      r = Math.sin(a)
    return coords.filter(([u, t]) =>
      qa.drive.clear({ x: x + c * u + r * t, z: z - r * u + c * t, a }, 'walk', false),
    )
  }, list)
  assert.deepEqual(flags, [])
}
const lift = async (level) => {
  await page.waitForFunction(
    () => document.querySelector('#prompt').innerText.includes('乘客梯'),
    null,
    { timeout: 15000 },
  )
  if (mobile) await tap('#prompt')
  else await page.keyboard.press('e')
  await page.waitForSelector('#takeLift', { timeout: 6000 })
  await tap('#takeLift')
  await page.waitForFunction(() => !document.querySelector('#liftDisplay').hidden)
  await page.keyboard.down('w')
  await page.waitForTimeout(1170)
  await shot('lift-' + level)
  await page.keyboard.up('w')
  await page.waitForFunction(
    (level) => qa.net.hotel.level === level && document.querySelector('#liftDisplay').hidden,
    level,
    { timeout: 35000 },
  )
  await page.waitForTimeout(1150)
  await page.waitForFunction(() => qa.net.recordAt(qa.s.person.x, qa.s.person.z)?.name.includes('客梯'))
  await shot('arrive-' + level)
}
try {
  await tap('#start')
  await page.evaluate(() => {
    const { net, s, drive, v } = qa
    qa.jump(
      net.stops.findIndex((st) => st.name === '东方广场'),
      'walk',
    )
    const { x, z, a } = net.sites.mall
    Object.assign(s.person, { x: x + 14.71 * Math.sin(a), z: z + 14.71 * Math.cos(a), a })
    v.first = true
    v.pitch = v.look = 0
    drive.stop()
  })
  await move([
    [0, 10.08],
    [0, 8],
    [2.32, 8],
    [2.32, 3.48],
    [6, 3.48],
    [6, -3.47],
  ])
  await collision([
    [0, 5.66],
    [0, 2.11],
    [4.79, 5.49],
    [5.18, -2.07],
    [6, -4.6],
    [7.02, -3.5],
  ])
  await shot('lobby-lift')
  await lift(18)
  await move(
    [
      [6, -1.19],
      [10.38, -1.19],
      [10.38, 0.888],
      [13.432, 0.888],
      [13.432, 2.887],
    ],
    18,
  )
  await collision([
    [16.27, 3.46],
    [16.27, 0.28],
    [19.54, 2.79],
    [20.61, 2.004],
    [10.09, 3.24],
    [9.708, 0.776],
    [14.11, 0.06],
  ])
  await shot('room')
  if (mobile) await tap('#prompt')
  else await page.keyboard.press('e')
  await tap('#innRest')
  const before = await page.evaluate(() => ({ p: { ...qa.s.person }, hour: qa.s.hour, day: qa.s.day }))
  await page.reload()
  await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 50000 })
  await tap('#start')
  const restored = await page.evaluate(() => ({
    p: qa.s.person,
    h: qa.net.y(qa.s.person.x, qa.s.person.z),
    hour: qa.s.hour,
    day: qa.s.day,
    level: qa.net.hotel.level,
  }))
  assert.equal(restored.level, 18)
  assert.equal(restored.day, before.day)
  assert.ok(Math.abs(before.hour - restored.hour) < 0.02)
  assert.ok(Math.hypot(before.p.x - restored.p.x, before.p.z - restored.p.z) < 0.02 && restored.h > 45)
  await move(
    [
      [13.432, 2.86],
      [11.64, 2.86],
      [13.432, 2.86],
      [13.432, 1.47],
      [18.38, 1.47],
      [19.726, 1.47],
    ],
    18,
  )
  await shot('window')
  await move(
    [
      [13.44, 1.47],
      [13.44, 0.888],
      [10.38, 0.888],
      [10.38, -1.19],
      [6, -1.19],
      [6, -3.47],
    ],
    18,
  )
  await lift(1)
  await move([
    [6, 3.48],
    [2.32, 3.48],
    [2.32, 8],
    [0, 8],
    [0, 10.08],
  ])
  await move([[0, 14.73]], 0)
  assert.equal(report.at(-1).covered, false)
  assert.deepEqual(issues, [])
  console.log('PASS', report.length, restored)
} finally {
  fs.writeFileSync(dir + 'hotel-path.json', JSON.stringify(report, null, 2))
  await browser.close()
}
