import assert from 'node:assert/strict'
import { boot, issues, url } from './edge.mjs'

// QA sets up the starting state only. All movement, orders and menu actions use input.
const pose = (x, z, a = -Math.PI / 2) => ({ x, z, a })
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
async function run(mobile) {
  const { browser, page } = await boot(mobile)
  const press = (key) => page.keyboard.press(key)
  const tap = (selector) => page.locator(selector).tap()
  const state = () =>
    page.evaluate(() => ({
      ...qa.s,
      ...qa.stats(),
      speed: qa.v.speed,
      first: qa.v.first,
      safe: qa.drive.clear(qa.s.person, 'walk'),
    }))
  const until = (condition, arg) => page.waitForFunction(condition, arg, { timeout: 15000 })
  const frames = async (n = 2) => until((f) => qa.stats().frame >= f, (await state()).frame + n)
  async function setup(options) {
    await page.evaluate((options) => {
      const { s, v } = qa
      Object.assign(s, qa.fresh(), options)
      Object.assign(v, { speed: 0, steer: 0, brake: false, look: 0, pitch: 0, first: true })
      qa.sync()
    }, options)
    await frames()
    assert.equal((await state()).safe, true, '起始位置不可通行')
  }
  async function hold(key, untilDone) {
    await page.keyboard.down(key)
    try {
      await untilDone()
    } finally {
      await page.keyboard.up(key)
    }
  }
  const brake = () => hold('Space', () => until(() => Math.abs(qa.v.speed) < 0.001))

  async function transfers(kind) {
    const start = await state()
    assert.equal(start.near, 'ride')
    const total = 10
    let baseline
    for (let i = 0; i < total; i++) {
      await press('f')
      await frames(1)
      assert.equal((await state()).mode, kind)
      await press('f')
      await frames(1)
      const end = await state()
      assert.equal(end.mode, 'walk')
      assert.equal(end.safe, true, '下车位置必须绕开墙面、行人和车体')
      assert.deepEqual(end.bike, start.bike)
      assert.deepEqual(end.car, start.car)
      if (kind === 'bike') assert.ok(end.person.z < end.bike.z, '贴墙停车应选择有空间的一侧')
      else assert.ok(end.person.z > 81, '路边停车优先落在人行面')
      if (i === 1) baseline = end.mem.geometries
      if (i > 1) assert.equal(end.mem.geometries, baseline, '重复换乘不应持续创建几何体')
    }
    console.log('反复换乘，静止车辆坐标与几何体计数稳定', kind, total, baseline)
  }

  async function desktop() {
    await page.click('#start')
    await press('h')
    for (const id of ['hud', 'bar', 'touch']) assert.equal(await page.isVisible('#' + id), false)
    await press('h')
    assert.ok(await page.isVisible('#hud'))
    await press('Escape')
    const paused = await state()
    assert.equal(paused.board, 'pause')
    await hold('w', () => page.waitForTimeout(260))
    const still = await state()
    assert.equal(still.frame, paused.frame)
    assert.deepEqual(still.person, paused.person)
    assert.equal(still.hour, paused.hour)
    await page.click('#quality')
    await frames()
    assert.equal((await state()).quality, 'low')
    console.log('暂停冻结时钟和移动，隐藏与恢复界面，低画质通过')

    await setup({ person: pose(-52, 59.2, Math.PI), quality: 'low' })
    await hold('w', () => until(() => qa.s.person.z > 60.12 && qa.v.speed === 0))
    const wall = await state()
    assert.ok(wall.person.z <= 60.31)
    assert.ok(wall.safe)
    await hold('w', () => hold('d', () => until(() => qa.s.person.x < -53.2)))
    const slide = await state()
    assert.ok(slide.person.z <= 60.31 && slide.safe)
    console.log('公园南墙阻挡与贴墙滑动', slide.person)
    await setup({ person: pose(-52, 59.19), bike: pose(-52, 60.1), quality: 'low' })
    await transfers('bike')
    await press('f')
    await press('r')
    const reset = await state()
    assert.equal(reset.mode, 'walk')
    assert.equal(reset.speed, 0)
    assert.ok(reset.safe && distance(reset.person, pose(-55, -7.24)) < 4.1)
    assert.deepEqual(reset.bike, pose(-52, 60.1))
    await press('Escape')
    await page.click('#recover')
    const found = await state()
    assert.deepEqual(found.bike, pose(-42, 4.27))
    assert.deepEqual(found.car, pose(-20, 4.02))
    console.log('复位保留停车点，找回车辆恢复初始位置')

    await setup({ person: pose(58, 81.56), car: pose(58, 80.02), quality: 'low' })
    await transfers('car')
    await press('f')
    // The instancing grid in world/batch.ts has boundaries at +/-64 m.
    await hold('w', async () => {
      await until(() => qa.s.car.x > 68)
      await press('f')
      assert.equal((await state()).mode, 'car', '行驶时不能直接跳车')
    })
    await brake()
    const far = await state()
    assert.ok(far.car.x > 68)
    await hold('s', () => until(() => qa.s.car.x < 60))
    await brake()
    const back = await state()
    assert.ok(back.car.x < 60)
    assert.equal(Math.abs(back.speed), 0)
    await press('f')
    const parked = await state()
    assert.equal(parked.mode, 'walk')
    assert.ok(parked.safe && parked.person.z > 81)
    assert.deepEqual(parked.car, back.car)
    console.log('车辆驶过 x=64 分区边界再倒回', far.car.x, back.car.x)

    await setup({ person: pose(134.5, 79.2), quality: 'low' })
    await hold('w', () => until(() => qa.s.person.x > 136.9 && qa.v.speed === 0))
    assert.ok((await state()).person.x < 137)
    await hold('s', () => until(() => qa.s.person.x < 134))
    assert.ok((await state()).safe)
    console.log('东侧边界限制与原路返回通过')

    await setup({ person: pose(-49, -8, 0), hour: 18.4, quality: 'low' })
    await press('e')
    assert.match(await page.innerText('#dialog'), /收摊/)
    assert.equal(await page.locator('#buy').count(), 0)
    await page.click('#rest')
    const tomorrow = await state()
    assert.ok(tomorrow.hour >= 7 && tomorrow.hour < 8)
    assert.equal(tomorrow.day, 2)
    await press('e')
    assert.ok(await page.isVisible('#buy'))
    await page.click('#close')
    await setup({ person: pose(-49, -8, 0), stock: { bun: 0, pie: 4 }, quality: 'low' })
    await press('e')
    assert.match(await page.innerText('#dialog'), /余量不足/)
    assert.equal(await page.locator('#buy').count(), 0)
    await page.click('#rest')
    // A same-day evening wait does not replenish inventory.
    if ((await state()).day === 1) {
      assert.equal((await state()).stock.bun, 0)
      await press('e')
      await page.click('#rest')
    }
    const restocked = await state()
    assert.equal(restocked.day, 2)
    assert.deepEqual(restocked.stock, { bun: 19, pie: 8 })
    assert.equal(restocked.money, 36)
    await press('e')
    await page.click('#buy')
    await until(() => qa.stats().progress > 0.15)
    await press('Escape')
    const held = await state()
    await page.waitForTimeout(220)
    assert.equal((await state()).progress, held.progress)
    await page.click('#close')
    await until(() => qa.stats().progress < 0)
    const sold = await state()
    assert.equal(sold.served, 1)
    assert.equal(sold.money, 34)
    assert.equal(sold.stock.bun, 18)
    assert.deepEqual(sold.bag, [{ name: '辣包子', count: 1 }])
    console.log('收摊、售罄、等待开门、补货和制作中暂停恢复通过')
  }

  async function touch() {
    await tap('#start')
    assert.ok(await page.isVisible('#stick'))
    const session = await page.context().newCDPSession(page)
    // Playwright tap handles buttons. Chromium native touch events keep one finger down for drags.
    const gesture = (type, x, y) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      })
    const stick = await page.locator('#stick').boundingBox()
    const x = stick.x + stick.width / 2,
      y = stick.y + stick.height / 2
    const start = await state()
    await gesture('touchStart', x, y)
    try {
      await gesture('touchMove', x, y - 44)
      await until((p) => Math.hypot(qa.s.person.x - p.x, qa.s.person.z - p.z) > 0.75, start.person)
    } finally {
      await gesture('touchEnd')
    }
    await frames()
    const stopped = await state()
    assert.equal(stopped.speed, 0)
    await gesture('touchStart', 470, 172)
    await gesture('touchMove', 555, 170)
    await gesture('touchEnd')
    assert.ok(Math.abs((await state()).person.a - stopped.person.a) > 0.1)
    await tap('[data-key="KeyC"]')
    assert.equal((await state()).first, false)
    await tap('#pause')
    assert.equal((await state()).board, 'pause')
    await tap('#close')
    await setup({ person: pose(-42, 5.66) })
    await tap('[data-key="KeyF"]')
    assert.equal((await state()).mode, 'bike')
    await tap('[data-key="Space"]')
    await tap('[data-key="KeyF"]')
    assert.equal((await state()).mode, 'walk')
    await setup({ person: pose(27, -8, 0) })
    await tap('[data-key="KeyE"]')
    await tap('#ch2')
    await tap('#buy')
    await until(() => qa.s.served === 1)
    const receipt = await state()
    assert.equal(receipt.money, 30)
    assert.deepEqual(receipt.bag, [{ name: '加辣夹饼', count: 1 }])
    await tap('#bag')
    await tap('#eat0')
    await tap('#close')
    assert.deepEqual((await state()).bag, [])
    console.log('触屏横屏摇杆、转向、镜头、暂停、换乘、购买加辣夹饼和食用通过')
  }

  try {
    await (mobile ? touch() : desktop())
    assert.deepEqual(issues, [])
  } catch (error) {
    console.error('补测失败', mobile ? 'touch' : 'desktop', await state().catch(() => null))
    throw error
  } finally {
    await browser.close()
  }
}
console.log('补充浏览器测试', url)
if (process.argv[2] !== 'touch') await run(false)
if (process.argv[2] !== 'desktop') await run(true)
