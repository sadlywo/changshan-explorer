import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, dir, issues } from './edge.mjs'

const mobile = process.env.MOBILE === '1',
  line = process.env.LINE || 'B1'
const standing = process.env.STAND === '1',
  late = process.env.LATE === '1'
const { browser, page, snap } = await boot(mobile)
const touch = mobile && (await page.context().newCDPSession(page))
const click = (id) => (mobile ? page.tap(id) : page.click(id))
const key = (k) => page.keyboard.press(k)
const press = (k, id) => (mobile ? click(id) : key(k))
const changed = () => page.waitForFunction(() => qa.bus.traveller.cabin.moving, null, { timeout: 3200 })
const log = []
async function shot(name) {
  const state = await page.evaluate(async () => {
    const { bus, city } = qa
    bus.hud()
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    const { coach } = window.trip
    const { root, cabin } = bus.traveller
    const people = city.town
      .getObjectByName('公交乘客')
      .children.filter((o) => o.visible && o.userData.coach === coach.index)
      .map((o) => root.position.distanceTo(o.position))
    const palm = root.getObjectByName('hand-1').getWorldPosition(root.position.clone())
    const dx = palm.x - coach.x,
      dz = palm.z - coach.z
    const blockers = ['#loc', '#nav', '#bar', '#bag', '#prompt', '#stick', '#cabinTools', '#rideGuide']
      .map((id) => [id, document.querySelector(id).getBoundingClientRect()])
      .filter(([, r]) => r.width > 0)
    const overlap = []
    for (const [i, [id, r]] of blockers.entries()) {
      if (r.x < 0 || r.y < 0 || r.right > innerWidth + 0.1 || r.bottom > innerHeight + 0.1)
        overlap.push(id)
      for (const [other, b] of blockers.slice(i + 1)) {
        if (
          Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 &&
          Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1
        )
          overlap.push([id, other])
      }
    }
    return {
      ...root.userData,
      visible: root.visible,
      ride: bus.ride?.route.no,
      stopped: coach.stop?.id,
      remaining: coach.remain,
      requested: bus.requested?.id,
      gap: Math.min(...people),
      passengers: people.length,
      palm: [
        dx * Math.cos(coach.a) - dz * Math.sin(coach.a),
        palm.y - root.position.y,
        dx * Math.sin(coach.a) + dz * Math.cos(coach.a),
      ],
      closest: cabin.nearest().id,
      yielding: cabin.yielding,
      overlap,
    }
  })
  log.push({ name, ...state })
  console.log(
    name,
    state.phase,
    state.seat,
    state.x.toFixed(2),
    state.z.toFixed(2),
    state.gap.toFixed(2),
  )
  if (!process.env.NO_SCREENSHOTS) await snap(name)
  assert.deepEqual(state.overlap, [], name + ' overlapping controls')
  if (state.visible) assert.ok(state.gap > 0.425, name + ' passenger clearance')
  return state
}
async function advance(goal) {
  await page.evaluate((goal) => window.trip.run(goal), goal)
}
async function steer(k, frames) {
  const [x, y] = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[k]
  if (touch) {
    const r = await page.locator('#stick').boundingBox()
    const p = { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] })
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: p.x + x * 48, y: p.y + y * 48, id: 1 }],
    })
    // Let the thumb settle on the joystick so the browser does not
    // interpret the synthetic movement as a high-speed fling.
    await page.waitForTimeout(160)
  } else await page.keyboard.down(k)
  try {
    await page.waitForFunction(([x, y]) => window.trip.f * -y + window.trip.r * x > 0.7, [x, y], {
      timeout: 3200,
    })
    await advance(frames)
  } finally {
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.keyboard.up(k)
  }
  await page.waitForFunction(() => !window.trip.f && !window.trip.r)
  if (touch) await page.waitForTimeout(350)
}
try {
  await click('#start')
  if (mobile) {
    await click('#pause')
    await click('#smooth')
    if (await page.evaluate(() => !!qa.stats().board)) await key('Escape')
  }
  await click('#busCity')
  await click('[data-line="' + (Number(line.slice(1)) - 1) + '"]')
  await click('[data-stop="0"]')
  await page.evaluate(() => {
    const { bus, s } = qa
    const { sim, tick, move, traveller } = bus
    const { route, stop } = sim.platform(s.person)
    const coach = sim.approaching(route, stop)
    const audit = { maxBody: 0, maxFastSpeed: 0, maxEye: 0, door: 0, invalid: 0 }
    // Capture real keyboard/joystick axes, and sample each gameplay step
    // exactly once. Do not assign any vehicle, avatar or passenger pose.
    bus.tick = () => 0
    bus.move = (_, f, r) => {
      window.trip.f = f
      window.trip.r = r
    }
    let last
    function run(goal) {
      for (let i = 0; i < 60 * 960; i++) {
        if (typeof goal === 'number' && i >= goal) return
        if (goal === 'board' && coach.stop === stop && coach.remain > 1) return
        if (goal === 'step' && traveller.root.userData.step >= traveller.root.userData.door) return
        if (goal === 'depart' && !coach.stop && coach.speed > 2 && traveller.ready()) return
        if (goal === 'settle' && !traveller.cabin.moving && traveller.ready()) return
        if (goal === 'approach' && traveller.cabin.yielding) return
        if (goal === 'dock' && coach.stop) return
        if (goal === 'late' && coach.stop && coach.remain < 0.76) return
        if (goal === 'stairs' && bus.exiting && traveller.root.userData.z > 1.18) return
        if (goal === 'outside' && !bus.ride && !bus.exiting) return
        tick(sim.elapsed, 1 / 60)
        if (bus.ride) move(1 / 60, window.trip.f, window.trip.r)
        if (!bus.exiting && !bus.ride) continue
        // Long stretches between stops need no render pass.
        if (
          (goal === 'dock' || goal === 'late' || goal === 'approach') &&
          !coach.stop &&
          !traveller.cabin.yielding
        )
          continue
        traveller.update()
        const { root, view } = traveller
        if (!root.visible) continue
        const { x, z, y, phase } = root.userData
        if (last) {
          const movement = Math.hypot(x - last.x, z - last.z, y - last.y)
          const elapsed = sim.elapsed - last.time
          if (elapsed > 0.017) audit.maxFastSpeed = Math.max(audit.maxFastSpeed, movement / elapsed)
          else if (movement > audit.maxBody) {
            audit.maxBody = movement
            audit.when = { goal, phase, i, from: [last.x, last.z, last.y], to: [x, z, y] }
          }
          if (qa.v.first && coach.stop && last.stopped && view && last.eye)
            audit.maxEye = Math.max(
              audit.maxEye,
              Math.hypot(...view.eye.map((v, i) => v - last.eye[i])),
            )
        }
        last = { x, z, y, time: sim.elapsed, eye: qa.v.first && view?.eye, stopped: coach.stop }
        if (z > 1.068 && z < 1.573) {
          audit.door++
          if (
            !coach.stop ||
            coach.remain <= 0.55 ||
            Math.abs(x - (phase === 'alighting' ? -0.85 : 3.185)) > 0.16
          )
            audit.invalid++
        }
      }
      throw Error('Unreached ' + goal)
    }
    window.trip = { coach, f: 0, r: 0, run, audit }
  })
  await advance('board')
  await press('e', '#prompt')
  await page.waitForFunction(() => !!qa.bus.ride)
  if (process.env.TURN_BACK) {
    await advance('step')
    const step = await shot('front-step')
    for (const requested of [true, false, true]) {
      await press('e', '#prompt')
      await page.waitForFunction((requested) => !!qa.bus.requested === requested, requested)
      assert.ok(await page.evaluate(() => qa.bus.ride && !qa.bus.exiting))
    }
    await advance('stairs')
    assert.equal((await shot('back-out')).stopped, step.stopped)
  } else {
    await advance('depart')
    const initial = await shot('01-auto')
    assert.equal(initial.ride, line)
    assert.equal(initial.seat, 10)
    if (!late) {
      await press('e', '#prompt')
      await page.waitForFunction(() => !!qa.bus.requested)
    }
    const target = await page.evaluate(() => qa.bus.requested?.id)
    await press('x', '#cabinPlan')
    await page.waitForSelector('[data-seat="1"]')
    assert.deepEqual(
      await page
        .locator('[data-seat]:disabled')
        .evaluateAll((buttons) => buttons.map((b) => +b.dataset.seat).sort((a, b) => a - b)),
      [2, 3, 7, 10, 11, 12],
    )
    await shot('02-plan')
    if (mobile) {
      await page.setViewportSize({ width: 390, height: 844 })
      await shot('03-portrait-plan')
      await page.setViewportSize({ width: 844, height: 390 })
    }
    await click('[data-seat="1"]')
    await changed()
    await advance(114)
    assert.equal((await shot('04-crossing')).phase, 'changing')
    await advance('settle')
    const back = await shot('05-rear-window')
    assert.ok(back.seat === 1 && back.sit === 1 && back.z < 0 && back.x < -3)
    await press('Space', '#cabinStand')
    await changed()
    await advance('settle')
    await advance(34)
    await press('c', '#skyCity')
    await page.waitForFunction(() => !qa.v.first)
    await steer('w', 130)
    const walking = await shot('06-aisle')
    assert.ok(walking.phase === 'walking' && walking.x > back.x + 1.8)
    await advance(50)
    const hold = await shot('07-handle')
    assert.ok(
      hold.holding > 0.99 &&
        Math.abs(hold.palm[1] - 1.461) < 0.045 &&
        Math.abs(hold.palm[2] + 0.479) < 0.045,
    )
    await press('c', '#skyCity')
    await page.waitForFunction(() => qa.v.first, null, { timeout: 3500 })
    if (mobile) {
      await page.setViewportSize({ width: 390, height: 844 })
      await shot('08-portrait')
      await page.setViewportSize({ width: 844, height: 390 })
    }
    await steer('s', 240)
    await advance(36)
    assert.equal((await shot('09-rear-limit')).x, -3.35)
    await steer('w', 360)
    await steer('a', 27)
    const near = await shot('10-driver-limit')
    assert.ok(near.closest === 13 && near.x === 2.19 && near.z < 0 && near.z >= -0.1)
    await press('Space', '#cabinStand')
    await changed()
    await advance('settle')
    const front = await shot('11-front-window')
    assert.equal(front.seat, 13)
    if (process.env.ALL_SEATS) {
      for (const id of [14, 9, 6, 5, 4, standing ? 13 : 1]) {
        await press('x', '#cabinPlan')
        await click('[data-seat="' + id + '"]')
        await changed()
        await advance('settle')
        const seat = await shot('seat-' + id)
        assert.equal(seat.seat, id)
        assert.equal(seat.sit, 1)
      }
    }
    if (standing) {
      await steer('s', 132)
      await advance('settle')
      await steer('d', 20)
      assert.equal((await shot('12-stand')).closest, 14)
    }
    assert.equal(
      await page.evaluate(() => qa.bus.requested?.id),
      target,
      'seat change preserves request',
    )
    await press('g', '#nav')
    await page.waitForFunction(() => qa.bus.rate === 6, null, { timeout: 3200 })
    await press('g', '#nav')
    await page.waitForFunction(() => qa.bus.rate === 24, null, { timeout: 3200 })
    await advance('approach')
    await advance('dock')
    if (late) {
      await advance('late')
      await press('e', '#prompt')
      await page.waitForFunction(() => qa.bus.exiting)
      assert.ok(await page.evaluate(() => window.trip.coach.doorHold > 1))
    }
    const exit = await shot('13-start-exit')
    assert.equal(exit.ride, undefined)
    if (standing) assert.ok(exit.x <= -1.75 && exit.sit === 0)
    else if (process.env.ALL_SEATS) assert.ok(exit.x < -3.4 && exit.z < -0.7 && exit.sit === 1)
    else assert.ok(exit.x > 1.95 && exit.z < -0.7 && exit.sit === 1)
    await advance('stairs')
    const stairs = await shot('14-rear-door')
    assert.ok(stairs.remaining > 0.55 && stairs.stopped)
    if (!late) assert.equal(stairs.stopped, target)
  }
  await advance('outside')
  const done = await shot('15-platform')
  assert.equal(done.visible, false)
  const audit = await page.evaluate(() => window.trip.audit)
  log.push({ audit })
  console.log(audit)
  assert.ok(audit.maxBody < 0.069 && audit.maxEye < 0.085 && audit.maxFastSpeed < 1.45)
  assert.ok(audit.door > 24 && !audit.invalid)
  assert.deepEqual(issues, [])
} catch (error) {
  await snap('failure')
  throw error
} finally {
  fs.writeFileSync(dir + 'cabin.json', JSON.stringify({ log, issues }, null, 2))
  await browser.close()
}
