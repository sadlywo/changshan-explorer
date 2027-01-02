import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const line = process.env.LINE || 'B1',
  mobile = process.env.MOBILE === '1'
const late = process.env.LATE === '1',
  smooth = process.env.SMOOTH === '1'
const { page, snap, browser } = await boot(mobile)
const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
const key = (k) => page.keyboard.press(k)
const action = () => (mobile ? click('#prompt') : key('e'))
const frames = []
const take = async (name, stage, view) => {
  const data = await page.evaluate(
    async ({ stage, view }) => {
      const { bus, city } = qa,
        { traveller } = bus
      const { step, coach, audit } = window.busTest
      // Key C may have switched modes since the preceding render. Begin
      // displacement measurements after the explicitly requested camera cut.
      traveller.update()
      if (stage !== null) {
        for (let i = 0; i < 60 * 17; i++) {
          const { door, step: q } = traveller.root.userData
          if (!traveller.root.visible || q >= door + stage) break
          const previous = { ...traveller.root.userData }
          const before = traveller.view
          step()
          traveller.update()
          if (traveller.root.visible) {
            const { x, z, y } = traveller.root.userData
            const diff = Math.hypot(previous.x - x, previous.z - z, previous.y - y)
            audit.longest = Math.max(audit.longest, diff)
            if (z > 1.068 && z < 1.573) {
              audit.atDoor++
              if (
                !coach.stop ||
                coach.remain <= 0.55 ||
                Math.abs(x - (bus.exiting ? -0.85 : 3.185)) > 0.168
              )
                audit.invalid++
            }
            const after = traveller.view
            if (qa.v.first && before && after) {
              const travel = Math.hypot(...before.eye.map((p, i) => p - after.eye[i]))
              if (coach.stop) audit.eye = Math.max(audit.eye, travel)
            }
          }
        }
      }
      const local = (v) => {
        const dx = v.x - coach.x,
          dz = v.z - coach.z
        return [
          dx * Math.cos(coach.a) - dz * Math.sin(coach.a),
          v.y,
          dx * Math.sin(coach.a) + dz * Math.cos(coach.a),
        ]
      }
      const project = ([x, h, z]) => [
        coach.x + x * Math.cos(coach.a) + z * Math.sin(coach.a),
        h,
        coach.z - x * Math.sin(coach.a) + z * Math.cos(coach.a),
      ]
      const views = {
        aisle: [[-1.96, 2.29, -0.08], [1.43, 1.54, 0.2], 74],
        seat: [[2.276, 1.934, -0.125], [0.178, 1.595, 0.765], 52],
        rear: [[0.98, 1.364, 4.3], [-0.785, 1, 1.18], 51],
        gate: [[1.57, 1.408, 4.468], [3.18, 0.964, 1.28], 49],
      }
      const cam = views[view]
      if (cam) qa.cam(project(cam[0]), project(cam[1]), cam[2])
      else qa.cam(null)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const { root } = traveller
      const limb = (name) => local(root.getObjectByName(name).getWorldPosition(root.position.clone()))
      const people = city.town
        .getObjectByName('公交乘客')
        .children.filter((o) => o.visible && o.userData.coach === coach.index)
        .map((o) => ({
          id: o.name,
          step: o.userData.phase,
          p: local(o.position),
          gap: root.position.distanceTo(o.position),
        }))
      const goal = qa.net.sites.station
      const base =
        0.042 +
        Math.min(0.118, Math.max(0, (66 - Math.hypot(goal.x - coach.x, goal.z - coach.z)) * 0.01))
      return {
        base,
        ride: bus.ride?.route.no,
        coach: coach.index,
        stopped: coach.stop?.id,
        remain: coach.remain,
        ...root.userData,
        visible: root.visible,
        eye: traveller.view?.eye,
        loc: local(root.position),
        feet: [limb('shoe-1'), limb('shoe1')],
        palm: limb('hand-1'),
        people,
        stop: bus.sim.platform(qa.s.person)?.stop.id,
        exiting: bus.exiting,
      }
    },
    { stage, view },
  )
  frames.push({ name, ...data })
  if (!process.env.NO_SCREENSHOTS) await snap(name)
  console.log(
    name,
    data.phase,
    data.step?.toFixed(2),
    data.loc.map((v) => v.toFixed(3)),
    Math.min(...data.people.map((r) => r.gap)).toFixed(2),
  )
  return data
}
try {
  await click('#start')
  if (smooth) {
    await key('Escape')
    await click('#smooth')
    if (await page.evaluate(() => !!qa.stats().board)) await key('Escape')
    assert.equal(await page.evaluate(() => qa.s.smooth), true)
  }
  await click('#busCity')
  await click('[data-line="' + (Number(line.slice(1)) - 1) + '"]')
  const i = +(process.env.INDEX || 0)
  if (await page.locator('[data-stop="' + i + '"][aria-current]').count()) await key('Escape')
  else await click('[data-stop="' + i + '"]')
  await page.evaluate((late) => {
    const { bus, s } = qa,
      { sim } = bus
    const { route, stop } = sim.platform(s.person)
    const coach = sim.approaching(route, stop)
    const tick = bus.tick
    bus.tick = () => 0
    const step = () => tick(sim.elapsed, 1 / 60)
    window.busTest = { coach, step, audit: { atDoor: 0, invalid: 0, longest: 0, eye: 0 } }
    for (let n = 0; n < 60 * 300; n++) {
      if (coach.stop === stop && (!late || coach.remain < 0.77)) return
      step()
    }
    throw Error('Bus did not approach')
  }, late)
  await action()
  const start = await take('01-queue', null)
  assert.equal(start.ride, line)
  if (!late) {
    await action()
    assert.ok(await page.evaluate(() => !qa.bus.ride && !qa.bus.exiting))
    await action()
    assert.equal(await page.evaluate(() => qa.bus.ride.route.no), line)
  }
  await take('02-gate', -2.4)
  const front = await take('03-step', 0.02)
  await key('c')
  await take('04-third', null)
  await take('05-shoes', null, 'gate')
  await key('c')
  await take('06-turn', 3.52)
  await take('07-aisle', 6.5)
  await key('c')
  await take('08-aisle-side', null)
  const bending = await take('09-sit', 14)
  assert.ok(bending.sit > 0.3 && bending.sit < 0.8)
  const seat = await take('10-reserved', 15.2, 'seat')
  await key('c')
  await take('11-seated', null)
  if (!late) {
    await page.evaluate(() => {
      const { coach, step } = window.busTest
      for (let n = 0; n < 60 * 20 && coach.stop; n++) step()
      if (coach.stop) throw Error('Bus failed to depart')
    })
    await action()
    assert.ok(await page.evaluate(() => !!qa.bus.requested))
  }
  await page.evaluate((late) => {
    const { coach, step } = window.busTest
    const { bus } = qa
    for (let i = 0; i < 60 * 960; i++) {
      if (late ? coach.stop && coach.remain < 0.77 : !bus.ride) return
      step()
    }
    throw Error('Alighting timed out')
  }, late)
  if (late) await action()
  const leave = await take('12-rise', null)
  await take('13-exit', -4.1)
  const rear = await take('14-rear', 0.995)
  await key('c')
  await take('15-alight', null, 'rear')
  await key('c')
  await take('16-pavement', 2.71)
  const done = await take('17-walk', 15)
  const audit = await page.evaluate(() => window.busTest.audit)
  console.log(audit)
  frames.push({ audit })
  assert.ok(
    audit.atDoor > 24 && audit.invalid === 0,
    'Doors must stay fully open through each crossing',
  )
  assert.ok(
    audit.longest < 0.065 && audit.eye < 0.085,
    'Missing steps or discontinuous first-person camera',
  )
  assert.equal(seat.phase, 'seated')
  assert.equal(seat.sit, 1)
  assert.ok(Math.abs(seat.x - 0.184) < 0.01 && Math.abs(seat.z - 0.828) < 0.01)
  assert.equal(leave.ride, undefined)
  assert.ok(leave.exiting)
  assert.equal(done.visible, false)
  assert.equal(done.exiting, false)
  for (const shot of frames.filter((f) => f.visible))
    assert.ok(
      shot.people.every((p) => p.gap > 0.425),
      shot.name + ' overlaps an NPC',
    )
  for (const [frame, hand] of [
    [front, 2.771],
    [rear, -0.436],
  ]) {
    assert.ok(frame.stopped && frame.remain > 0.55)
    assert.ok(
      Math.hypot(frame.palm[0] - hand, frame.palm[2] - 1.029) < 0.04,
      JSON.stringify(frame.palm),
    )
    const h = frame.feet.map((f) => f[1]).sort((a, b) => a - b)
    const base = frame.base
    assert.ok(
      Math.abs(h[1] - base - 0.582) < 0.04 && Math.abs(h[0] - base - 0.363) < 0.04,
      JSON.stringify(h),
    )
  }
  assert.deepEqual(issues, [])
} catch (err) {
  await snap('failure').catch(() => {})
  throw err
} finally {
  fs.writeFileSync(
    dir + 'player.json',
    JSON.stringify({ line, mobile, smooth, late, frames, issues }, null, 2),
  )
  await browser.close()
}
