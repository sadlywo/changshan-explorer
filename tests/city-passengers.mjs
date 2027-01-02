import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const line = (process.env.LINE || 'B1').toUpperCase()
assert.ok(['B1', 'B2'].includes(line), 'Set LINE=B1 or LINE=B2')
const audit = process.env.AUDIT === '1'
const { page, snap, browser } = await boot()
const report = []
const key = (k) => page.keyboard.press(k)
const frame = async (name, t, view = 'side') => {
  const data = await page.evaluate(
    async ({ t, view }) => {
      const { bus, cam, city } = qa
      const { sim } = bus,
        { coach, stop, advance } = window.dock
      if (t >= 0) {
        if (!coach.stop) {
          for (let n = 0; n < 60 * 280 && coach.stop !== stop; n++) advance()
          if (coach.stop !== stop) throw Error('Missed arrival')
        }
        const seconds = 12 - coach.remain
        for (let n = 0; n < Math.round((t - seconds) * 60); n++) advance()
      }
      const p = coach.route.pose(stop.at)
      const project = ([x, y, z]) => [
        p.x + x * Math.cos(p.a) + z * Math.sin(p.a),
        y,
        p.z - x * Math.sin(p.a) + z * Math.cos(p.a),
      ]
      const views = {
        side: [[0.7, 1.62, 6.75], [0.8, 1.25, 1.14], 57],
        rear: [[0.88, 1.46, 4.71], [-0.78, 0.91, 1.34], 49],
        front: [[1.19, 1.45, 4.67], [3.18, 0.93, 1.22], 49],
        inside: [[-2.26, 2.1, 0], [1.97, 1.61, 0], 82],
        back: [[2.87, 2.25, 0.133], [-1.45, 1.52, 0], 84],
      }
      const camera = views[view]
      if (camera) cam(project(camera[0]), project(camera[1]), camera[2])
      else cam(null)
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      const local = (o) => {
        const x = o.position.x - p.x,
          z = o.position.z - p.z
        return [
          x * Math.cos(p.a) - z * Math.sin(p.a),
          o.position.y,
          x * Math.sin(p.a) + z * Math.cos(p.a),
        ].map((v) => +v.toFixed(3))
      }
      const joint = (o, name) =>
        local({ position: o.getObjectByName(name).getWorldPosition(poseVector(o)) })
      const poseVector = (o) => o.position.clone()
      const people = city.town
        .getObjectByName('公交乘客')
        .children.filter((o) => o.visible && o.userData.coach === coach.index)
        .map((o) => ({
          id: o.name,
          ...o.userData,
          loc: local(o),
          hand: joint(o, 'hand-1'),
          feet: [joint(o, 'shoe-1'), joint(o, 'shoe1')],
        }))
      return {
        t,
        people,
        route: coach.route.no,
        coach: coach.index,
        stop: stop.id,
        ride: bus.ride?.index,
        hud: document.querySelector('#loc').textContent,
        elapsed: sim.elapsed,
      }
    },
    { t, view },
  )
  if (name) await snap(name)
  data.hud = await page.locator('#loc').textContent()
  report.push({ name, ...data })
  console.log(
    name,
    data.people.map((r) => r.phase + ':' + r.id + ' ' + r.loc.join(',')).join(' / '),
    data.hud,
  )
  return data
}
try {
  await page.click('#start')
  // Hold only transit time, leaving rendering, input, HUD and the actual
  // simulator intact. Advance in exactly the same 60 Hz steps as a ride.
  await page.evaluate((line) => {
    const { sim } = qa.bus
    const step = sim.tick,
      route = sim.routes.find((r) => r.no === line),
      stop = route.stops[0]
    const coach = sim.approaching(route, stop)
    if (coach.stop) throw Error('Test must start before the first coach arrives')
    qa.s.person = { ...stop.pos }
    qa.v.first = true
    sim.tick = () => {}
    const advance = () => step(sim.elapsed, 1 / 60)
    window.dock = { coach, stop, advance, step }
  }, line)
  if (audit) {
    if (await page.evaluate(() => qa.s.quality === 'high')) {
      await key('Escape')
      await page.click('#quality')
    }
    assert.equal(await page.evaluate(() => qa.s.quality), 'low')
    for (const station of [3, 0]) {
      await key('j')
      await page.click('[data-line="' + (line === 'B1' ? 0 : 1) + '"]')
      await page.click('[data-stop="' + station + '"]')
      const here = await page.evaluate(() => {
        const { sim } = qa.bus
        const { route, stop } = sim.platform(qa.s.person)
        return [route.no, route.stops.indexOf(stop), qa.bus.rate]
      })
      assert.deepEqual(here, [line, station, 1])
    }
  }
  const waiting = await frame('01-wait', -1)
  assert.equal(waiting.route, line)
  const queue = waiting.people.filter((o) => o.phase === 'waiting')
  assert.ok(queue.length > 0)
  const arrival = await frame('02-docked', 0)
  for (const a of queue) assert.deepEqual(arrival.people.find((o) => o.id === a.id)?.loc, a.loc)
  if (audit)
    await page.evaluate(() => {
      qa.s.person.x += 0.32
    })
  await key('e')
  const open = await frame('03-start', 0.829, 'back')
  assert.equal(open.ride, arrival.coach)
  if (audit)
    assert.ok(
      await page.evaluate(() => {
        const { x, z } = qa.bus.ride.stop.pos
        return Math.hypot(x - qa.s.person.x, z - qa.s.person.z) < 0.01
      }),
      'Boarding must persist the safe stop, even from an offset',
    )
  const entering = await frame('04-front-step', 2.572, 'front')
  const boarding = entering.people.find((r) => r.phase === 'boarding')
  assert.ok(
    boarding &&
      boarding.loc[0] > 2.9 &&
      boarding.loc[0] < 3.5 &&
      boarding.loc[2] > 1 &&
      boarding.loc[2] < 1.57,
  )
  const exiting = await frame(
    '05-rear-step',
    arrival.people.some((r) => r.phase === 'waiting' && r.slot === 2) ? 3.258 : 4.65,
    'rear',
  )
  const alighting = exiting.people.find((r) => r.phase === 'alighting')
  assert.ok(
    alighting &&
      Math.abs(alighting.loc[0] + 0.85) < 0.24 &&
      alighting.loc[2] > 1 &&
      alighting.loc[2] < 1.58,
  )
  for (const [r, x] of [
    [alighting, -0.436],
    [boarding, 2.771],
  ]) {
    assert.ok(Math.hypot(r.hand[0] - x, r.hand[2] - 1.029) < 0.025, 'hand on rail')
    const [low, high] = r.feet.slice().sort((a, b) => a[1] - b[1])
    assert.ok(
      Math.abs(low[1] - 0.405) < 0.02 && Math.abs(high[1] - 0.624) < 0.02,
      'feet planted on both stair treads',
    )
  }
  await frame('06-aisle', 5, 'inside')
  await frame('07-seat', 7.3, 'back')
  const seated = await frame('08-full', 10.46, 'back')
  const passengers = seated.people.filter((r) => r.phase === 'seated')
  assert.equal(passengers.length, 1 + queue.length)
  for (const a of queue) assert.ok(passengers.some((r) => r.id === a.id && a.seed === r.seed))
  assert.ok(seated.people.some((o) => o.phase === 'walking' && o.loc[0] < -4))
  const ride = await frame('09-view', 11, 'ride')
  assert.ok(ride.hud.includes('乘客 ' + (passengers.length + 3) + ' 人'))
  await frame('10-depart', 13.5)
  await page.evaluate(() => {
    const { coach, advance } = window.dock
    for (let n = 0; n < 60 * 650 && !coach.stop; n++) advance()
    if (!coach.stop) throw Error('Second stop not reached')
    window.dock.stop = coach.stop
  })
  const next = await frame('11-next', 0, 'back')
  assert.notEqual(arrival.stop, next.stop)
  for (const seated of passengers)
    assert.ok(
      next.people.some((r) => r.id === seated.id && r.seed === seated.seed && r.phase === 'seated'),
    )
  const nextEnd = await frame('12-change', 11, 'back')
  for (const f of [open, entering, exiting, seated, next, nextEnd]) {
    const inCabin = f.people.filter((o) => o.loc[2] < 1.193)
    assert.ok(f.hud.includes('乘客 ' + (inCabin.length + 3) + ' 人'), f.hud + ' at ' + f.t)
  }
  assert.notEqual(nextEnd.people.filter((o) => o.phase === 'seated').length, passengers.length)
  assert.ok(nextEnd.people.some((o) => o.phase === 'walking' && passengers.some((r) => r.id === o.id)))
  await key('e')
  assert.ok(await page.evaluate(() => !qa.bus.ride && qa.s.mode === 'walk'))
  if (audit) {
    await key('Escape')
    await page.click('#afterdark')
    const evening = await frame('13-evening', 11, 'back')
    assert.equal(evening.elapsed, nextEnd.elapsed)
    assert.deepEqual(evening.people, nextEnd.people)
    // Skip the next coach's entire visit in one JS task. The previous
    // passengers must still disembark even with no rendered stop frame.
    const incoming = await page.evaluate(() => {
      const { sim } = qa.bus
      const { coach, stop, advance } = window.dock
      for (let n = 0; n < 60 * 13 && coach.stop; n++) advance()
      if (coach.stop) throw Error('Coach did not depart')
      for (let n = 0; n < 30; n++) advance()
      const next = sim.approaching(coach.route, stop)
      for (let n = 0; n < 60 * 480 && next.stop !== stop; n++) advance()
      if (next.stop !== stop) throw Error('Replacement coach did not arrive')
      for (let n = 0; n < 60 * 12.5; n++) advance()
      window.dock.coach = next
      return next.index
    })
    const skipped = await frame('14-skipped', -1)
    assert.ok(skipped.people.some((o) => o.coach === incoming && o.phase === 'walking'))
    await page.reload({ timeout: 40000 })
    await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 40000 })
    await page.click('#start')
    const restored = await page.evaluate(() => {
      const { bus, s } = qa
      const here = bus.sim.platform(s.person)
      const visible = qa.city.town.getObjectByName('公交乘客').children.filter((o) => o.visible)
      return [
        here?.route.no,
        here?.stop.id,
        s.quality,
        s.mode,
        bus.rate,
        !!bus.ride,
        !!bus.requested,
        visible.some((o) => o.userData.phase === 'walking'),
      ]
    })
    assert.deepEqual(restored, [line, next.stop, 'low', 'walk', 1, false, false, false])
    report.push({ restored })
  }
  assert.deepEqual(issues, [])
} finally {
  fs.writeFileSync(dir + 'passengers.json', JSON.stringify({ report, issues }, null, 2))
  await browser.close()
}
