import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, dir, issues } from './edge.mjs'

const mobile = process.env.MOBILE === '1',
  source = process.env.LINE || 'B1',
  destination = process.env.TO || (source === 'B1' ? 'B2' : 'B1'),
  via = process.env.VIA || 'park'
const { browser, page, snap } = await boot(mobile)
const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
const key = (k) => page.keyboard.press(k)
const action = () => (mobile ? click('#prompt') : key('e'))
const menu = () => (mobile ? click('#busCity') : key('j'))
const log = []
const shot = async (name) => {
  if (!process.env.NO_SCREENSHOTS) await snap(name)
  else
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
  const frame = await page.evaluate(() => {
    const { bus, s } = qa
    const screens = []
    qa.city.town.traverseVisible((obj) => {
      if (obj.material?.userData?.message)
        screens.push([obj.material.name, obj.material.userData.message])
    })
    return {
      ride: bus.ride?.route.no,
      nearby: bus.ride
        ? bus.sim.fleet
            .filter((b) => Math.hypot(b.x - bus.ride.x, b.z - bus.ride.z) < 36)
            .map((b) => [b.index, b.route.no, b.x, b.z, b.speed, b.remain])
        : [],
      at: bus.sim.platform(s.person)?.stop.id,
      rate: bus.rate,
      requested: bus.requested?.name,
      transfer: bus.transfer?.end.name,
      guide: document.querySelector('#rideGuide').innerText,
      screens,
    }
  })
  log.push({ name, ...frame })
  console.log(name, frame.ride || '步行', frame.at, frame.transfer || frame.requested || '')
  return frame
}
const advance = async (goal) => {
  const result = await page.evaluate((goal) => {
    const { bus, s } = qa
    let elapsed = 0
    for (;;) {
      const here = bus.sim.platform(s.person),
        ride = bus.ride
      if (goal === 'ready' && here && !ride) {
        const b = bus.sim.approaching(here.route, here.stop)
        if (b.stop === here.stop && b.remain > 0.55 && bus.rate === 1) return { elapsed }
      }
      if (goal === 'rolling' && ride && !ride.stop && ride.speed > 2) return { elapsed }
      if (goal === 'exit' && !ride) return { elapsed }
      if (elapsed >= 1800) break
      elapsed += qa.step()
    }
    return { failed: true, goal, elapsed }
  }, goal)
  assert.ok(!result.failed, JSON.stringify(result))
}
async function board() {
  await action()
  if (!(await page.evaluate(() => !!qa.bus.ride))) {
    await advance('ready')
    await action()
  }
  assert.ok(await page.evaluate(() => !!qa.bus.ride))
}
async function layout() {
  const overlaps = await page.evaluate(() => {
    const blocks = ['#bar', '#loc', '#rideGuide', '#prompt', '#nav', '#bag']
      .map((selector) => [selector, document.querySelector(selector).getBoundingClientRect()])
      .filter(([, r]) => r.width)
    const problems = []
    for (const [i, [name, a]] of blocks.entries()) {
      if (a.left < -0.1 || a.right > innerWidth + 0.1 || a.top < -0.1 || a.bottom > innerHeight + 0.1)
        problems.push([name, a.toJSON()])
      for (const [other, b] of blocks.slice(i + 1))
        if (
          Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
          Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
        )
          problems.push([name, other])
    }
    return problems
  })
  assert.deepEqual(overlaps, [])
}
try {
  await click('#start')
  const lines = await page.evaluate(() =>
    qa.bus.sim.routes.map((r) => ({
      line: r.no,
      stops: r.stops.map((s) => ({ id: s.id, name: s.name })),
    })),
  )
  const first = lines.findIndex((l) => l.line === source),
    second = lines.findIndex((l) => l.line === destination)
  const before = lines[first].stops,
    after = lines[second].stops
  const a = before.findIndex((s) => s.id === via),
    b = after.findIndex((s) => s.id === via)
  assert.ok(a >= 0 && b >= 0)
  const from = (a + before.length - 1) % before.length
  const last = process.env.DEST
    ? after.findIndex((s) => s.id === process.env.DEST)
    : (b + (process.env.DEEP === '1' ? 3 : 1)) % after.length
  assert.ok(last >= 0 && last !== b)
  const index = (last - b + after.length) % after.length
  const target = after[last]
  const option = '[data-to="' + destination + '"][data-via="' + via + '"]'
  const inventory = () => page.evaluate(() => [qa.s.car, qa.s.bike, qa.s.money])
  const original = await inventory()
  await menu()
  await click('[data-line="' + first + '"]')
  await click('[data-stop="' + from + '"]')
  await page.evaluate(() => {
    const { stop } = qa.bus.sim.platform(qa.s.person)
    const { x, z, a } = stop.pos
    const px = x + 1.75 * Math.cos(a) - 0.23 * Math.sin(a),
      pz = z - 1.75 * Math.sin(a) - 0.23 * Math.cos(a)
    qa.cam([px + Math.sin(a + 0.32) * 3.03, 1.76, pz + Math.cos(a + 0.32) * 3.03], [px, 1.89, pz], 52)
  })
  const waiting = await shot('01-platform')
  assert.equal(waiting.at, lines[first].stops[from].id)
  const firstLine = lines[first].line
  const firstStop = lines[first].stops[from].name
  assert.ok(
    waiting.screens.some(
      ([n, v]) =>
        n === firstLine + ' · ' + firstStop + ' · 电子站牌' &&
        v.includes('下一班') &&
        !v.includes('待定'),
    ),
  )
  await page.evaluate(() => qa.cam(null))
  await board()
  await page.waitForFunction(() => !document.querySelector('#rideGuide').hidden)
  const docked = await shot('02-cabin')
  assert.equal(docked.ride, lines[first].line)
  assert.ok(
    docked.screens.some(
      ([n, v]) =>
        n === firstLine + ' · 车内报站屏' && v.includes('到站 ' + firstStop) && v.includes('发车'),
    ),
  )
  await layout()
  if (mobile) {
    await page.setViewportSize({ width: 375, height: 812 })
    await shot('02-portrait')
    await layout()
    await page.setViewportSize({ width: 844, height: 390 })
  }
  await menu()
  assert.equal(await page.locator('[data-stop]').count(), lines[first].stops.length)
  assert.ok(await page.locator('[data-line="' + second + '"]').isDisabled())
  assert.equal(
    await page
      .locator('.trStop time')
      .filter({ hasText: /稍后|待定/ })
      .count(),
    0,
  )
  const forecast = await page.evaluate(() => {
    const { sim, ride } = qa.bus
    const state = () => sim.fleet.map((b) => [b.m, b.next, b.speed, b.travel, b.remain, b.stop?.id])
    const before = state()
    const stops = ride.route.stops
    const eta = stops.map((stop) => sim.estimate(ride, stop, true))
    return { eta, changed: JSON.stringify(before) !== JSON.stringify(state()) }
  })
  assert.equal(forecast.changed, false)
  assert.equal(forecast.eta[from], 0)
  assert.ok(
    forecast.eta
      .slice(from + 1)
      .concat(forecast.eta.slice(0, from))
      .every((seconds, i, all) => Number.isFinite(seconds) && seconds > (i ? all[i - 1] + 12 : 0)),
    JSON.stringify(forecast),
  )
  if (source === 'B2') assert.ok(Math.max(...forecast.eta) > 239)
  await shot('03-schedule')
  await click('#planChange')
  await click(option)
  assert.equal(await page.locator(option).getAttribute('aria-pressed'), 'true')
  await shot('04-connection')
  const visible = await page.locator('[data-connect]').evaluateAll((nodes) =>
    nodes.every((node) => {
      const box = node.getBoundingClientRect()
      const clip = node.closest('article').getBoundingClientRect()
      return box.top >= clip.top && box.bottom <= clip.bottom && box.right <= clip.right
    }),
  )
  assert.equal(visible, true)
  const connect = '[data-connect="' + (index - 1) + '"]'
  await click(connect)
  assert.equal(await page.evaluate(() => qa.bus.requested.id), via)
  await click('#rideGuide [data-plan]')
  assert.equal(await page.locator(connect).getAttribute('aria-pressed'), 'true')
  await click(connect)
  assert.ok(await page.evaluate(() => !qa.bus.requested && !qa.bus.transfer))
  await click('#rideGuide [data-plan]')
  await click(option)
  await click(connect)
  await advance('rolling')
  const rolling = await shot('05-in-motion')
  assert.equal(rolling.transfer, target.name)
  assert.ok(
    rolling.screens.some(
      ([n, v]) => n === firstLine + ' · 车内报站屏' && v.includes('下一站 ' + before[a].name),
    ),
  )
  await click('#nav')
  await click('#nav')
  await advance('exit')
  await page.waitForFunction(() => document.body.classList.contains('bus-change'))
  const change = await shot('06-transfer')
  assert.equal(change.at, via)
  assert.equal(change.ride, undefined)
  assert.equal(change.transfer, target.name)
  assert.equal(change.rate, 1)
  if (mobile) await click('#rideGuide [data-plan]')
  else await action()
  assert.equal(await page.evaluate(() => qa.bus.sim.platform(qa.s.person).route.no), lines[second].line)
  await board()
  const connected = await shot('07-next-line')
  assert.equal(connected.ride, lines[second].line)
  assert.equal(connected.requested, target.name)
  assert.equal(connected.transfer, undefined)
  assert.ok(connected.guide.includes(target.name) && connected.guide.includes('还有 ' + index + ' 站'))
  await click('#nav')
  await click('#nav')
  await advance('exit')
  await page.waitForFunction(() => document.querySelector('#rideGuide').hidden)
  const end = await shot('08-arrived')
  assert.equal(end.at, target.id)
  assert.equal(end.ride, undefined)
  assert.equal(end.requested, undefined)
  assert.equal(end.rate, 1)
  assert.deepEqual(await inventory(), original)
  assert.deepEqual(issues, [])
} catch (error) {
  await shot('failure').catch(() => {})
  throw error
} finally {
  fs.writeFileSync(
    dir + 'journey.json',
    JSON.stringify({ mobile, source, destination, via, log, issues }, null, 2),
  )
  await browser.close()
}
