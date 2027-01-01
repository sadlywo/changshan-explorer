import { boot, issues, dir } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { page: p, snap, browser } = await boot()
const press = (k) => p.keyboard.press(k)
const state = () =>
  p.evaluate(() => ({
    p: qa.drive.pos(),
    mode: qa.s.mode,
    near: qa.stats().near,
    bag: qa.s.bag,
    money: qa.s.money,
    speed: qa.v.speed,
  }))
async function hold(k, fn, arg = null, timeout = 13500) {
  await p.keyboard.down(k)
  try {
    await p.waitForFunction(fn, arg, { timeout })
  } finally {
    await p.keyboard.up(k)
  }
}
async function moveTo(id, mode) {
  await press('m')
  await p.locator('.cs-stop-list button').nth(id).click()
  await p.locator('[data-mode=' + mode + ']').click()
  await p.click('.cs-jump')
  await p.waitForSelector('.cs-atlas', { state: 'hidden', timeout: 3500 })
  assert.equal((await state()).mode, mode)
}
async function buy(name) {
  assert.equal((await state()).near, name)
  await press('e')
  if (name === 'bun') await p.click('#plus')
  await p.click('#buy')
  await p.waitForTimeout(1800)
  await snap(name)
  await p.waitForFunction(() => qa.stats().progress === -1)
}
const events = []
async function mark(name) {
  const s = await state()
  console.log(name, s.p, s.mode, s.money)
  events.push({ name, ...s })
}
try {
  await p.click('#start')
  await hold('w', () => qa.stats().near === 'bun')
  await buy('bun')
  await mark('breakfast')
  await moveTo(0, 'bike')
  await hold('w', () => qa.s.bike.x > -48)
  await hold('Space', () => qa.v.speed < 0.01)
  await snap('bike')
  await mark('cycle')
  await press('f')
  assert.equal((await state()).mode, 'walk')
  await press('f')
  assert.equal((await state()).mode, 'bike')
  await moveTo(2, 'walk')
  await buy('pie')
  await mark('pie')
  assert.equal((await state()).money, 26)
  await moveTo(8, 'car')
  await mark('bridge')
  await snap('start-bridge')
  const start = await state()
  await hold('w', (p) => Math.hypot(qa.s.car.x - p.x, qa.s.car.z - p.z) > 125, start.p, 41000)
  await snap('bridge')
  await hold('w', (p) => Math.hypot(qa.s.car.x - p.x, qa.s.car.z - p.z) > 261, start.p, 40000)
  await hold('Space', () => qa.v.speed < 0.001)
  await mark('across')
  await snap('across')
  await hold('s', () => qa.v.speed < -1)
  await hold('Space', () => Math.abs(qa.v.speed) < 0.01)
  await press('f')
  assert.equal((await state()).mode, 'walk')
  await mark('getout')
  const before = await state()
  await p.reload()
  await p.waitForSelector('#start:enabled', { timeout: 30000 })
  await p.click('#start')
  await mark('restored')
  const after = await state()
  assert.equal(after.money, 26)
  assert.deepEqual(before.bag, after.bag)
  assert.ok(Math.hypot(after.p.x - before.p.x, after.p.z - before.p.z) < 0.1)
  await moveTo(11, 'car')
  await press('m')
  await p.locator('.cs-stop-list button').nth(4).click()
  await snap('plan')
  await p.click('.cs-navigate')
  await p.waitForSelector('.cs-way:visible')
  await snap('guide')
  await mark('route')
  assert.deepEqual(issues, [])
  console.log('PASS')
} catch (e) {
  console.log(await state())
  await snap('failure')
  throw e
} finally {
  fs.writeFileSync(dir + 'trip.json', JSON.stringify({ events, issues }, null, 2))
  await browser.close()
}
