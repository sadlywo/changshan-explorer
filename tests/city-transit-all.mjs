import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, dir, issues } from './edge.mjs'

const { page, browser, snap } = await boot()
page.setDefaultTimeout(6500)
const key = (k) => page.keyboard.press(k)
const click = (selector) => page.locator(selector).click()
const routeButton = (index) => '[data-line="' + index + '"]'
const stopButton = (index) => '[data-stop="' + index + '"]'
const snapshot = async (name) => {
  if (!process.env.NO_SCREENSHOTS) await snap(name)
}
const report = { lines: [], rides: [], checks: [], failures: [] }
const state = () =>
  page.evaluate(() => {
    const { bus, s } = qa
    const ride = bus.ride
    const here = bus.sim.platform(s.person)
    const b = here && bus.sim.approaching(here.route, here.stop)
    return {
      board: qa.stats().board,
      atlas: !document.querySelector('.cs-atlas').hidden,
      mode: s.mode,
      rate: bus.rate,
      requested: bus.requested?.id,
      route: here?.route.no,
      station: here?.stop.id,
      ready: !!here && b?.stop === here.stop && b?.remain > 0.55,
      ride: ride?.route.no,
      coach: ride?.index,
      docked: ride?.stop?.id,
      speed: ride?.speed,
      position: ride && [ride.x, ride.z, ride.m],
      nearby:
        ride &&
        bus.sim.fleet
          .filter((b) => b !== ride && Math.hypot(b.x - ride.x, b.z - ride.z) < 18)
          .map(({ index, x, z, speed }) => ({ index, x, z, speed })),
      first: qa.v.first,
      near: qa.stats().near,
      clear: qa.drive.clear(s.person, 'walk', false),
      seated: document.body.classList.contains('on-bus'),
      prompt: document.querySelector('#prompt').textContent,
      toast: document.querySelector('#toast').textContent,
    }
  })
const possessions = () => page.evaluate(() => ({ bike: qa.s.bike, car: qa.s.car, money: qa.s.money }))
const record = (message) => {
  report.checks.push(message)
  console.log(message)
}
const activeRoute = () => page.locator('[data-line].active').getAttribute('data-line')
async function frozen(panel) {
  const take = () =>
    page.evaluate(() => ({
      t: qa.stats().t,
      fleet: qa.bus.sim.fleet.map((b) => [b.index, b.m, b.remain]),
    }))
  const before = await take()
  await page.waitForTimeout(200)
  assert.deepEqual(await take(), before, panel + ' must pause every bus')
}
async function openTimetable(line, button = 'j') {
  await key(button)
  assert.equal((await state()).board, 'transit', button + ' should open the timetable')
  if ((await activeRoute()) !== String(line)) await click(routeButton(line))
  assert.equal(await activeRoute(), String(line))
}
async function stationAt(line, i) {
  const r = report.lines[line]
  const s = await state()
  assert.equal(s.ride, undefined)
  assert.equal(s.seated, false)
  assert.equal(s.mode, 'walk')
  assert.equal(s.rate, 1)
  assert.equal(s.requested, undefined)
  assert.equal(s.route, r.no)
  assert.equal(s.station, r.stops[i].id)
  assert.equal(s.clear, true, r.stops[i].name + ' physical collision')
  assert.equal(s.near, 'bus')
}
// Exercise the production controller in 60 Hz steps between user actions.
// There is no teleport along a route and no assignment to player or coach data.
async function advance(until, limit = 800) {
  const result = await page.evaluate(
    ({ until, limit }) => {
      const { bus, s } = qa
      let elapsed = 0
      // Step the whole game clock so signals never jump back after a fast-forward.
      for (;;) {
        const ride = bus.ride,
          stop = bus.sim.platform(s.person)
        if (until === 'wait' && stop) {
          const coach = bus.sim.approaching(stop.route, stop.stop)
          if (coach.stop === stop.stop && coach.remain > 1.25 && bus.rate === 1) return { elapsed }
        }
        if (until === 'depart' && ride && !ride.stop && ride.speed > 1) return { elapsed }
        if (until === 'alight' && !ride) return { elapsed }
        if (until === 'dock' && ride?.stop) return { elapsed }
        if ((until === 'depart' && !ride) || (until === 'dock' && !ride)) break
        if (elapsed >= limit) break
        elapsed += qa.step()
      }
      const here = bus.sim.platform(s.person)
      const fleet = bus.sim.fleet
        .filter((b) => b.route === here?.route)
        .map((b) => ({ id: b.index, m: b.m, speed: b.speed, eta: bus.sim.estimate(b, here.stop) }))
      return { elapsed, failed: true, fleet }
    },
    { until, limit },
  )
  if (result.failed)
    throw Error(
      until +
        ' timed out after ' +
        Math.round(result.elapsed) +
        ' simulated seconds ' +
        JSON.stringify({ ...(await state()), fleet: result.fleet }),
    )
  return result.elapsed
}
async function board(line, i) {
  const s = await state()
  assert.equal(s.station, report.lines[line].stops[i].id)
  if (!s.ready) {
    await key('e')
    const after = await state()
    if (!after.ride) {
      assert.ok(after.rate === 16 || after.ready, 'waiting must speed up to 16×')
      await advance('wait', 240)
    }
  }
  if (!(await state()).ride) {
    if (i % 2) {
      await page.waitForFunction(() => document.querySelector('#prompt').textContent.includes('上车'))
      await click('#prompt')
    } else await key('e')
  }
  const now = await state()
  assert.equal(now.ride, report.lines[line].no)
  assert.equal(now.docked, report.lines[line].stops[i].id)
  assert.equal(now.rate, 1)
  assert.equal(now.seated, true)
  assert.equal(now.requested, undefined)
  return now.coach
}
async function checkPauseAndView(line, dest) {
  await snapshot('seated')
  await key('c')
  assert.equal((await state()).first, false)
  await click('#skyCity')
  assert.equal((await state()).first, true)
  await openTimetable(line, 'm')
  await frozen('onboard timetable')
  assert.ok(await page.locator(routeButton(1 - line)).isDisabled())
  await snapshot('route-menu')
  await click(stopButton(dest))
  assert.equal((await state()).requested, report.lines[line].stops[dest].id)
  await openTimetable(line)
  assert.match(await page.locator(stopButton(dest)).textContent(), /取消预约/)
  await click(stopButton(dest))
  assert.equal((await state()).requested, undefined)
  await key('Escape')
  assert.equal((await state()).board, 'pause')
  await frozen('pause')
  await key('Escape')
  assert.equal((await state()).board, '')
  assert.equal((await state()).ride, report.lines[line].no)
  for (const n of [6, 24, 1]) {
    await key('g')
    assert.equal((await state()).rate, n)
  }
  record('摄像机、乘车选站 M/J、禁用跨线、取消预约、暂停和 1/6/24 倍速')
}
async function roundTrip(line) {
  const { no, stops } = report.lines[line]
  await openTimetable(line)
  assert.equal(await page.locator('[data-stop]').count(), stops.length)
  const active = await page.locator('[data-stop="0"][aria-current]').count()
  if (active) await key('Escape')
  else await click(stopButton(0))
  await stationAt(line, 0)
  for (const [i, from] of stops.entries()) {
    const next = (i + 1) % stops.length,
      to = stops[next]
    const coach = await board(line, i)
    if (!line && !i) await checkPauseAndView(line, next)
    const wait = await advance('depart', 24)
    assert.equal((await state()).docked, undefined)
    await key('e')
    assert.equal((await state()).requested, to.id)
    await key('e')
    assert.equal((await state()).requested, undefined)
    const auto = i % 2 === 1
    if (auto) {
      await openTimetable(line)
      await click(stopButton(next))
      assert.equal((await state()).requested, to.id)
    }
    await click('#nav')
    assert.equal((await state()).rate, 6)
    await key('g')
    assert.equal((await state()).rate, 24)
    const ride = await advance(auto ? 'alight' : 'dock')
    assert.equal((await state()).rate, 1)
    if (!auto) {
      const b = await state()
      assert.equal(b.docked, to.id)
      assert.equal(b.coach, coach)
      if (line === 1 && to.id === 'station') await snapshot('station-arrival')
      if (i === 2) {
        await openTimetable(line, 'm')
        assert.match(await page.locator(stopButton(next)).textContent(), /已到站/)
        await click(stopButton(next))
      } else await key(i === 4 ? 'f' : 'e')
    }
    await stationAt(line, next)
    report.rides.push({ no, from: from.name, to: to.name, coach, wait, ride, auto })
    console.log(no, from.name, '→', to.name, auto ? '预约' : '手动')
  }
}
try {
  await click('#start')
  const initial = await possessions()
  report.lines = await page.evaluate(() =>
    qa.bus.sim.routes.map((route) => ({
      no: route.no,
      stops: route.stops.map(({ name, id, pos }) => ({
        id,
        name,
        allowed: qa.city.allowed(pos.x, pos.z, 0.35),
        clear: qa.drive.clear(pos, 'walk', false),
      })),
    })),
  )
  console.log(JSON.stringify(report.lines))
  const all = report.lines.flatMap((r) => r.stops)
  assert.equal(all.length, 16)
  assert.ok(all.every((s) => s.allowed && s.clear))
  const local = report.lines[0].stops.some((s) => s.id === 'citrus')
  assert.deepEqual(
    report.lines[0].stops.map((s) => s.name),
    [
      '白马公园',
      '红旗街',
      '北门老街',
      ...(local ? ['塔山公园', '柑橘市场'] : ['邮政钟楼', '塔山公园']),
      '白马路东',
    ],
  )
  assert.deepEqual(
    report.lines[1].stops.map((s) => s.name),
    ['白马公园', '紫港体育馆', '东方广场', '常山站', '滨江路'],
  )
  assert.deepEqual(
    report.lines[2].stops.map((s) => s.name),
    local
      ? ['白马公园', '文峰东路旅店', '晴记小馆', '北门老街', '西门大街']
      : ['白马公园', '北门老街', '西门大街', '晴记小馆', '文峰东路旅店'],
  )
  await key('m')
  assert.equal((await state()).atlas, true)
  await frozen('city map')
  await key('m')
  assert.equal((await state()).atlas, false)
  await openTimetable(0)
  await frozen('timetable')
  await key('Escape')
  assert.equal((await state()).board, '')
  record('16 处站台无遮挡，地图和站牌暂停正常')
  // Choose a stop with a long enough ETA to cancel accelerated waiting.
  await openTimetable(0)
  await click(stopButton(3))
  await stationAt(0, 3)
  await key('e')
  assert.equal((await state()).rate, 16)
  await key('e')
  assert.equal((await state()).rate, 1)
  record('按 E 取消加速候车')
  await key('e')
  assert.equal((await state()).rate, 16)
  const start = await page.evaluate(() => ({ ...qa.s.person }))
  await page.keyboard.down('Shift')
  // At Tashan Park a fixture cuts across the sidewalk about 2 m to
  // the left. Walk diagonally away from the kerb to pass behind it.
  if (local) await page.keyboard.down('s')
  await page.keyboard.down('a')
  try {
    await page.waitForFunction(() => !qa.bus.sim.platform(qa.s.person) && qa.bus.rate === 1, null, {
      timeout: 4200,
    })
  } finally {
    await page.keyboard.up('a')
    if (local) await page.keyboard.up('s')
    await page.keyboard.up('Shift')
  }
  assert.equal((await state()).ride, undefined)
  assert.equal((await state()).mode, 'walk')
  const moved = await page.evaluate((p) => Math.hypot(qa.s.person.x - p.x, qa.s.person.z - p.z), start)
  assert.ok(moved > 4.4, 'must walk out of the boarding area')
  report.exit = { stop: report.lines[0].stops[3].name, keys: local ? 'Shift+A+S' : 'Shift+A', moved }
  record('沿人行道走离站台自动停止候车加速')
  await roundTrip(0)
  await roundTrip(2)
  // Finish at B2's platform for the reset test below.
  await roundTrip(1)
  assert.equal(report.rides.length, 16)
  assert.deepEqual(await possessions(), initial)
  record('三条线路闭环及白马公园换乘，私家车、自行车与余额保留')
  await board(1, 0)
  await advance('depart', 24)
  await key('e')
  await key('g')
  await key('r')
  const reset = await state()
  assert.equal(reset.ride, undefined)
  assert.equal(reset.rate, 1)
  assert.equal(reset.requested, undefined)
  assert.equal(reset.seated, false)
  assert.equal(reset.mode, 'walk')
  await key('m')
  assert.equal((await state()).atlas, true)
  await key('Escape')
  await openTimetable(0)
  await click(stopButton(1))
  await stationAt(0, 1)
  record('预约后按 R 离车复位，可重新打开地图和选站')
  const afterReset = await possessions()
  const onboard = await board(0, 1)
  await openTimetable(0)
  await click(stopButton(4))
  const target = report.lines[0].stops[4].id
  for (const i of [2, 3]) {
    await advance('depart', 24)
    await key('g')
    await advance('dock')
    const stop = await state()
    assert.equal(stop.requested, target)
    assert.equal(stop.coach, onboard)
    assert.equal(stop.rate, 1)
    assert.equal(stop.docked, report.lines[0].stops[i].id)
  }
  await advance('depart', 24)
  await click('#pause')
  await frozen('booked ride')
  await click('#close')
  assert.equal((await state()).requested, target)
  await advance('alight')
  await stationAt(0, 4)
  record('跨两站预约仍保留，行车途中暂停恢复，到达指定站自动下车')
  await board(0, 4)
  await advance('depart', 24)
  await key('e')
  await key('g')
  await page.reload({ timeout: 40000 })
  await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 40000 })
  await click('#start')
  await stationAt(0, 4)
  assert.deepEqual(await possessions(), afterReset)
  record('途中刷新后恢复在最近站台，处于步行状态，清除预约和倍速')
  assert.deepEqual(issues, [])
} catch (error) {
  const context = await state().catch(() => null)
  report.failures.push({ error: String(error), context })
  console.error(context)
  await snapshot('failure').catch(() => {})
  throw error
} finally {
  fs.writeFileSync(dir + 'all-stations.json', JSON.stringify({ ...report, issues }, null, 2))
  await browser.close()
}
