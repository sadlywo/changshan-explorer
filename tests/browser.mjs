import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { browser, page, snap } = await boot()
const press = (key) => page.keyboard.press(key)
const state = () => page.evaluate(() => ({ ...qa.stats(), ...qa.s, speed: qa.v.speed }))
const until = (fn, val = null, timeout = 12000) => page.waitForFunction(fn, val, { timeout })
const go = async (key, fn, val = null) => {
  await page.keyboard.down(key)
  try {
    await until(fn, val)
  } finally {
    await page.keyboard.up(key)
  }
}
const steps = []
const record = async (label) => {
  const { p, mode, speed, money, stock, bag } = await state()
  steps.push({ label, p, mode, speed, money, stock, bag })
  console.log(label, p, mode, speed, money, bag)
}
async function face(x, z) {
  let a = (await state()).p
  let change = a.a - Math.atan2(a.x - x, a.z - z)
  change = Math.atan2(Math.sin(change), Math.cos(change)) / 0.0033
  await page.mouse.move(700, 470)
  await page.mouse.down()
  const n = Math.ceil(Math.abs(change) / 540)
  for (let j = 0; j < n; j++) {
    if (j > 0) {
      await page.mouse.up()
      await page.mouse.move(700, 470)
      await page.mouse.down()
    }
    await page.mouse.move(700 + change / n, 470, { steps: 5 })
  }
  await page.mouse.up()
}
async function walk(x, z, stop = 0.3) {
  await face(x, z)
  await go('w', ([x, z, r]) => Math.hypot(qa.s.person.x - x, qa.s.person.z - z) < r, [x, z, stop])
}
async function capture(name) {
  await press('h')
  await snap(name)
  await press('h')
}
async function brake() {
  await go('Space', () => Math.abs(qa.v.speed) < 0.01)
}
async function food(kind) {
  const bun = kind === 'bun'
  assert.equal((await state()).near, kind)
  await press('e')
  if (bun) {
    await page.click('#plus')
    await page.click('#close')
    assert.equal((await state()).money, 36)
    await press('e')
    await page.click('#plus')
  } else await page.click('#ch0')
  await snap(kind + '-order')
  await page.click('#buy')
  await press('e')
  await press('e')
  await until(() => qa.stats().progress > 0.29)
  await capture(kind + '-making')
  await until(() => qa.stats().progress < 0)
  await record(kind)
}
try {
  await page.click('#start')
  await record('出生')
  await go('w', () => qa.stats().near === 'bun')
  await walk(-49, -8.09)
  await food('bun')
  assert.equal((await state()).stock.bun, 17)
  await walk(-49, -6.93, 0.18)
  await walk(-49, 2, 0.35)
  await walk(-42, 2.68, 0.28)
  await press('f')
  assert.equal((await state()).mode, 'bike')
  await record('自行车')
  await press('p')
  assert.equal(await page.evaluate(() => qa.v.push), true)
  await go('w', () => qa.s.bike.x > -41.4)
  await brake()
  await capture('pushing')
  await press('p')
  assert.equal(await page.evaluate(() => qa.v.push), false)
  await page.keyboard.down('w')
  await until(() => qa.s.bike.x > -37)
  await capture('bike')
  await until(() => qa.s.bike.x > -29)
  await page.keyboard.up('w')
  await brake()
  await record('停车')
  await press('f')
  assert.equal((await state()).mode, 'walk')
  await walk(-20, 5.38, 0.26)
  await press('f')
  assert.equal((await state()).mode, 'car')
  await go('s', () => qa.v.speed < -1.05)
  await brake()
  await record('倒车')
  await press('c')
  await capture('driver')
  await press('c')
  await page.keyboard.down('w')
  await until(() => qa.s.car.x > -12)
  await press('f')
  assert.equal((await state()).mode, 'car')
  await capture('car')
  await until(() => qa.s.car.x > 26 - qa.v.speed ** 2 / 18)
  await page.keyboard.up('w')
  await brake()
  await record('过路口')
  await press('f')
  assert.equal((await state()).mode, 'walk')
  await walk(22.4, 5.33, 0.3)
  await walk(22.4, -6.85, 0.3)
  await walk(27, -7.99, 0.35)
  await press('t')
  await food('pie')
  let info = await state()
  assert.equal(info.stock.pie, 7)
  assert.equal(info.money, 26)
  assert.deepEqual(info.bag, [
    { name: '辣包子', count: 2 },
    { name: '不辣夹饼', count: 1 },
  ])
  await page.reload()
  await until(() => window.qa?.stats().frame > 2)
  await page.click('#start')
  await record('刷新')
  const resumed = await state()
  for (let key of ['money', 'stock', 'bag', 'car', 'bike', 'person'])
    assert.deepEqual(resumed[key], info[key])
  await press('b')
  await page.click('#eat0')
  await page.click('#close')
  assert.equal((await state()).bag[0].count, 1)
  await press('r')
  await press('w')
  await until(() => qa.s.person.x < -54)
  await press('Escape')
  await page.click('#recover')
  assert.equal((await state()).bike.x, -42)
  await press('t')
  await walk(-49, -8.2, 0.4)
  await press('e')
  await page.click('#buy')
  await page.keyboard.down('s')
  await page.waitForTimeout(170)
  await page.keyboard.up('s')
  assert.equal((await state()).progress, -1)
  assert.equal((await state()).money, 26)
  assert.deepEqual(issues, [])
  console.log('核心路线通过')
} catch (e) {
  console.log(await state())
  await snap('failure')
  throw e
} finally {
  fs.writeFileSync(dir + 'route.json', JSON.stringify({ steps, issues }, null, 2))
  await browser.close()
}
