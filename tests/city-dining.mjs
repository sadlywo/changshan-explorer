import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, issues, dir } from './edge.mjs'

const mobile = process.env.MOBILE === '1'
const { page, browser, snap } = await boot(mobile)
page.setDefaultTimeout(6500)
const report = { mobile, visits: [], purchases: [], reloads: [], issues }
const shops = [
  [
    'dazhong',
    '阿禾餐馆',
    [
      ['梅干菜扣肉', 14],
      ['蒸臭豆腐', 8],
    ],
  ],
  [
    'donglu',
    '东篱饭店',
    [
      ['辣椒炒肉', 10],
      ['口水鸡', 12],
    ],
  ],
  ['duoyuan', '小枝饰品铺', []],
  ['yaoji', '阿溪黑鱼面', [['黑鱼面', 8]]],
  [
    'tiantian',
    '桥头小炒',
    [
      ['炒脆肠', 10],
      ['生炒鸡', 12],
    ],
  ],
  [
    'chungeng',
    '柚里人家',
    [
      ['剁椒蒸海鲈鱼', 16],
      ['啤酒鸭', 14],
    ],
  ],
]
const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
const shot = async (name) => {
  if (!process.env.NO_SCREENSHOTS) await snap(name)
}
const dialog = (kind) => page.waitForSelector('#dialog.' + kind + ':not([hidden])')
const key = (k) => page.keyboard.press(k)
const account = () =>
  page.evaluate(() => {
    const { s, net, decode } = qa
    const fields = ({ money, served, stock, bag }) => ({ money, served, stock, bag })
    const slot = net.data.edition === 'illustration' ? 'cs-roam-illustration-v1' : 'cs-roam-urban-v1'
    return {
      now: fields(s),
      saved: fields(decode(localStorage.getItem(slot))),
      inside: net.dinerAt(s.person.x, s.person.z)?.key,
    }
  })
async function verify(key, expected) {
  const result = await account()
  assert.equal(result.inside, key)
  assert.deepEqual(result.now, expected)
  assert.deepEqual(result.saved, expected, 'Saved meal and payment should match the live state')
}
async function reload(key, expected) {
  await page.reload({ timeout: 60000 })
  await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 50000 })
  await click('#start')
  await verify(key, expected)
  report.reloads.push({ key, ...expected })
}
async function walk(shop) {
  const path = await page.evaluate((shop) => {
    const { net, drive, s } = qa
    const site = shop === 'donglu' || shop === 'dazhong' ? shop : 'youxiang'
    Object.assign(s, qa.fresh())
    qa.sync()
    const station = net.extraStops.get(site)
    if (station === undefined || !qa.jump(station, 'walk'))
      throw Error('Missing street arrival for ' + site)
    const q = net.eateries.find((p) => p.key === shop)
    if (!q) throw Error('Missing diner ' + shop)
    const world = (o, u, v) => ({
      x: o.x + u * Math.cos(o.a) + v * Math.sin(o.a),
      z: o.z - u * Math.sin(o.a) + v * Math.cos(o.a),
      a: o.a,
    })
    const local = (o) => {
      const x = o.x - q.x,
        z = o.z - q.z
      return [x * Math.cos(q.a) - z * Math.sin(q.a), x * Math.sin(q.a) + z * Math.cos(q.a)]
    }
    const p = s.person,
      start = { ...p }
    const status = () => ({
      uv: local(p),
      inside: net.indoors(p.x, p.z),
      place: net.dinerAt(p.x, p.z)?.key,
      name: net.recordAt(p.x, p.z)?.name,
      y: net.y(p.x, p.z),
      near: qa.stats().near,
    })
    const entry = status()
    function go(to) {
      const dist = () => Math.hypot(p.x - to.x, p.z - to.z)
      p.a = Math.atan2(p.x - to.x, p.z - to.z)
      for (let i = Math.round((dist() * 60) / 1.58); i > 0; i--) drive.tick(1 / 60, 1, 0, false, false)
      drive.stop()
      return { ...status(), error: dist(), target: local(to) }
    }
    const approach = [6.22, 4.54, 3.07, 0.15, -1.08].map((v) => world(q, 0, v))
    if (site === 'youxiang' && shop !== 'chungeng')
      approach.unshift(world(net.sites[site], 0, shop === 'tiantian' ? 1.48 : 12.4))
    const inside = approach.map(go)
    const checks = [
      [-5.2, 0],
      [5.2, 0],
      [0, -5.2],
      [-3.18, 5.165],
      [3.18, 5.165],
      [-1.149, 4.46],
      [1.149, 4.46],
      [0, -2.15],
      [-0.1, -3.21],
      [-3.06, 0.14],
      [3.06, 3.07],
      [0, -4.63],
    ]
    const clear = [
      [-0.64, 4.46],
      [0.64, 4.46],
    ]
    if (shop === 'duoyuan') {
      for (const side of [-1, 1]) {
        checks.push([side * 4.78, 1.56])
        for (const z of [-1.12, 1.45, 1.76, 4.31]) {
          checks.push([side * 2.828, z])
          clear.push([side * 3.75, z])
        }
      }
    }
    if (shop === 'chungeng') checks.push([-3.84, 1.61], [3.84, 1.61])
    const leaks = checks.filter(([u, v]) => drive.clear(world(q, u, v), 'walk', false))
    const blocked = clear.filter(([u, v]) => !drive.clear(world(q, u, v), 'walk', false))
    const hit = go(world(q, 0, -2.15))
    const outside = [...approach.slice().reverse(), start].map(go)
    const back = approach.map(go)
    return { shop, entry, inside, outside, back, hit, leaks, blocked }
  }, shop)
  report.visits.push(path)
  console.log(shop, 'counter', path.hit.uv, 'exit', path.outside.at(-1).error, 'leaks', path.leaks)
  const all = path.inside.concat(path.outside, path.back)
  const failed = all.filter((p) => p.error > 0.092)
  assert.deepEqual(failed, [], shop + ' blocked walking route ' + JSON.stringify(failed))
  assert.ok(!path.entry.place && !path.outside.at(-1).place)
  for (const point of [...path.inside.slice(-4), ...path.back.slice(-4)]) {
    assert.ok(point.inside && point.place === shop)
    assert.ok(Math.abs(point.y - 0.174) < 0.015)
    assert.equal(point.near, 'record')
  }
  assert.deepEqual(path.leaks, [])
  assert.deepEqual(path.blocked, [])
  assert.ok(
    path.hit.uv[1] < -1.25 && path.hit.uv[1] > -1.5,
    'Counter should stop the player in front of the worktop',
  )
}
async function open(name, n) {
  await page.waitForSelector('#prompt:not([hidden])')
  if (mobile) await click('#prompt')
  else await key('e')
  await dialog('record')
  assert.ok((await page.innerText('#dialog')).includes(name))
  const button = page.locator('#seeMenu')
  assert.equal(await button.count(), n ? 1 : 0)
  if (!n) return
  await click('#seeMenu')
  await dialog('dining')
  assert.equal(await page.innerText('#dialog h2'), name)
  assert.equal(await page.locator('#dialog button[id^=dish]').count(), n)
}
async function preview() {
  const frame = await page.locator('#turnPlate canvas').evaluate((c) => {
    const { width: w, height: h } = c
    const copy = document.createElement('canvas')
    copy.width = w
    copy.height = h
    const context = copy.getContext('2d', { willReadFrequently: true })
    context.drawImage(c, 0, 0)
    const pixels = context.getImageData(0, 0, w, h).data
    let count = 0,
      hash = 0
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 100) continue
      count++
      hash = (Math.imul(hash, 31) + pixels[i] + pixels[i + 1] * 256 + pixels[i + 2] * 65536 + i) >>> 0
    }
    return { w, h, count, hash }
  })
  assert.ok(frame.count > frame.w * frame.h * 0.035, 'Empty meal preview')
  return frame
}
const images = new Set()
try {
  await click('#start')
  for (const [shop, title, menu] of shops) {
    await walk(shop)
    const expected = { money: 36, served: 0, bag: [], stock: { bun: 19, pie: 8 } }
    await verify(shop, expected)
    await open(title, menu.length)
    await shot(shop + '-entry')
    await click('#close')
    await verify(shop, expected)
    if (!menu.length) continue
    const choices = menu.map((_, i) => i)
    if (shop === 'dazhong') choices.push(0)
    for (const i of choices) {
      const [dish, cost] = menu[i]
      await open(title, menu.length)
      assert.ok((await page.innerText('#dialog header')).includes('¥' + expected.money))
      await click('#dish' + i)
      assert.equal(await page.locator('#dish' + i).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('#dialog [aria-pressed=true]').count(), 1)
      assert.equal(await page.innerText('#payMeal'), '打包' + dish + ' · ¥' + cost)
      assert.ok((await page.innerText('#taste')).length > 8)
      const before = await preview()
      await click('#turnPlate')
      await shot(shop + '-dish-' + i)
      const after = await preview()
      assert.notEqual(after.hash, before.hash, dish + ' did not rotate')
      images.add(before.hash)
      await verify(shop, expected)
      await click('#payMeal')
      await page.waitForSelector('#dialog', { state: 'hidden' })
      expected.money -= cost
      expected.served++
      const found = expected.bag.find((i) => i.name === dish)
      if (found) found.count++
      else expected.bag.push({ name: dish, count: 1 })
      await verify(shop, expected)
      report.purchases.push({ shop, dish, cost, before, after, money: expected.money })
      console.log('paid', dish, cost, expected.money)
    }
    if (shop === 'dazhong') {
      assert.equal(expected.money, 0)
      await open(title, menu.length)
      assert.ok(await page.isDisabled('#payMeal'))
      assert.equal(await page.innerText('#payMeal'), '余额不足')
      await click('#close')
      await verify(shop, expected)
      await reload(shop, structuredClone(expected))
    }
    if (mobile) await click('#bag')
    else await key('b')
    await dialog('bag')
    await shot(shop + '-bag')
    while (expected.bag.length) {
      const item = expected.bag[0]
      assert.ok((await page.innerText('#dialog')).includes(item.name + ' × ' + item.count))
      await click('#eat0')
      if (--item.count === 0) expected.bag.shift()
      await verify(shop, expected)
    }
    assert.equal(await page.locator('#dialog button[id^=eat]').count(), 0)
    await click('#close')
    if (shop === 'chungeng') await reload(shop, expected)
  }
  assert.equal(report.visits.length, 6)
  assert.equal(images.size, 9)
  assert.equal(report.purchases.length, 10)
  assert.deepEqual(issues, [])
  console.log('6 shops, 9 distinct dishes, 10 orders, 2 page reloads')
} catch (error) {
  report.failure = String(error)
  await snap('failure').catch(() => {})
  throw error
} finally {
  fs.writeFileSync(dir + 'dining.json', JSON.stringify(report, null, 2))
  await browser.close()
}
