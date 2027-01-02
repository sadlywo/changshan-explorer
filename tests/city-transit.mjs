import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const mobile = !!process.env.MOBILE
const { browser, page: p, snap } = await boot(mobile)
try {
  const click = (s) => (mobile ? p.tap(s) : p.click(s))
  await click('#start')
  const vehicles = () => p.evaluate(() => JSON.stringify([qa.s.car, qa.s.bike]))
  const orig = await vehicles()
  const seq = await p.evaluate(() =>
    qa.bus.sim.routes.map((r) => ({
      line: r.no,
      length: r.length,
      signals: r.knots.filter((k) => k.axis != null).length,
      stops: r.stops.map((s) => [
        s.name,
        qa.city.allowed(s.pos.x, s.pos.z, 0.35),
        qa.drive.clear(s.pos, 'walk', false),
      ]),
    })),
  )
  console.log(JSON.stringify(seq))
  assert.equal(seq.flatMap((r) => r.stops).length, 16)
  assert.ok(seq.every((r) => r.signals > 0 && r.stops.every(([, walk, clear]) => walk && clear)))
  const wait = (fn) => p.waitForFunction(fn, null, { timeout: 90000 })
  const step = (fn) => p.evaluate(fn)
  const dot = (i) => click('[data-stop="' + i + '"]')
  const bus = (i) => click('[data-line="' + i + '"]')
  if (mobile) await click('#busCity')
  else await p.keyboard.press('j')
  await snap('timetable')
  const rail = !!process.env.RAIL || process.env.LINE === 'B2'
  const route = rail ? 1 : process.env.LINE === 'B3' ? 2 : 0
  const target = rail ? '滨江路' : route === 2 ? seq[2].stops[1][0] : '红旗街'
  await bus(route)
  await dot(rail ? 3 : 0)
  await wait(() => qa.stats().near === 'bus')
  await snap('atstop')
  await click('#prompt')
  await wait(() => {
    let b = qa.bus.sim.platform(qa.s.person)
    return qa.bus.ride || (b && qa.bus.sim.approaching(b.route, b.stop).stop === b.stop)
  })
  if (!(await step(() => !!qa.bus.ride))) {
    await p.waitForTimeout(850)
    await snap('doors')
    await click('#prompt')
  }
  await wait(() => !!qa.bus.ride)
  await snap('cabin')
  await step(() => {
    let { x, z, a } = qa.bus.ride
    let c = Math.cos(a),
      s = Math.sin(a)
    qa.cam([x + 9 * c + 6 * s, 2.21, z - 9 * s + 6 * c], [x, 1.34, z], 49)
  })
  await snap('coach')
  await p.keyboard.press('h')
  await step(() => {
    const { x, z, a } = qa.bus.ride
    const c = Math.cos(a),
      s = Math.sin(a)
    qa.cam([x + 8 * c - 7.8 * s, 2.18, z - 8 * s - 7.8 * c], [x, 1.43, z], 44)
  })
  await snap('exterior')
  await step(() => qa.cam(null))
  await snap('seat')
  await p.keyboard.press('h')
  await step(() => qa.cam(null))
  await click('#skyCity')
  await snap('chase')
  await click('#busCity')
  await dot(rail ? 4 : 1)
  assert.equal(await step(() => qa.bus.requested?.name), target)
  await click('#nav')
  await click('#nav')
  await wait(() => qa.bus.ride?.speed > 3)
  await snap('moving')
  await wait(() => !qa.bus.ride)
  await snap('alighted')
  assert.equal(await vehicles(), orig)
  const out = await step(() => ({
    at: qa.bus.sim.platform(qa.s.person)?.stop.name,
    mode: qa.s.mode,
    clear: qa.drive.clear(qa.s.person, 'walk', false),
    rate: qa.bus.rate,
    t: qa.stats().t,
  }))
  console.log(out)
  assert.equal(out.mode, 'walk')
  assert.equal(out.rate, 1)
  assert.equal(out.clear, true)
  assert.equal(out.at, target)
  assert.deepEqual(issues, [])
  fs.writeFileSync(dir + 'transit.json', JSON.stringify({ seq, out }, null, 2))
} finally {
  await browser.close()
}
