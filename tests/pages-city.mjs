import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'

// Exercise the same static entry and controls available to an anonymous visitor.
const url = new URL(process.env.BASE_URL || 'https://sadlywo.github.io/changshan-explorer/')
assert.ok(!url.searchParams.has('qa'))
const base = new URL('./', url).href
const dir = 'output/playwright/' + (process.env.RUN || 'pages-city') + '/'
fs.mkdirSync(dir, { recursive: true })
const issues = []
const runs = []
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })

async function check(mobile) {
  const id = mobile ? 'mobile' : 'desktop'
  const viewport = mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 }
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  page.setDefaultTimeout(14000)
  const report = { id, viewport, resources: [], steps: [] }
  runs.push(report)
  page.on('response', (r) => {
    if (!r.url().startsWith('http')) return
    report.resources.push([r.status(), new URL(r.url()).pathname])
    if (!r.url().startsWith(base) || r.status() >= 400) issues.push([id, r.status(), r.url()])
  })
  page.on('requestfailed', (r) => issues.push([id, r.url(), r.failure()?.errorText]))
  page.on('pageerror', (error) => issues.push([id, error.message]))
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push([id, msg.text()])
  })
  const press = (key) => page.keyboard.press(key)
  const click = (target) => {
    const control = typeof target === 'string' ? page.locator(target) : target
    return mobile ? control.tap() : control.click()
  }
  const visible = (selector, regex) => page.locator(selector).filter({ hasText: regex }).waitFor()
  const snap = async (name) => {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )
    await page.screenshot({ path: dir + id + '-' + name + '.jpg', quality: 92 })
    const status = (await page.locator('#hud').isVisible())
      ? await page.locator('#loc').innerText()
      : ''
    report.steps.push([name, status])
    console.log(id, name, status)
  }
  const choose = async (name) => {
    await click(page.locator('.cs-stop-list button').filter({ hasText: name }))
    assert.equal(await page.locator('.cs-plan strong').innerText(), name)
  }
  const jump = async (name, mode) => {
    await choose(name)
    await click('[data-mode=' + mode + ']')
    await click('.cs-jump')
    await page.locator('.cs-atlas').waitFor({ state: 'hidden' })
    await visible('#loc', { car: '驾车', walk: '步行', bike: '骑行' }[mode])
    await visible('#toast', name)
    await page.locator('#toast').waitFor({ state: 'hidden' })
  }
  const hold = async (key, until) => {
    await page.keyboard.down(key)
    try {
      await until()
    } finally {
      await page.keyboard.up(key)
    }
  }
  const rolling = async () => {
    await visible('#loc', /驾车\s+[1-9]\d* km\/h/)
    report.moving = await page.locator('#loc').innerText()
  }
  const stopped = () => visible('#loc', /驾车\s+0 km\/h/)
  async function touchDrive() {
    const session = await page.context().newCDPSession(page)
    const stick = await page.locator('#stick').boundingBox()
    assert.ok(stick)
    const x = stick.x + stick.width / 2,
      y = stick.y + stick.height / 2
    const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', [{ x, y }])
    try {
      await touch('touchMove', [{ x, y: y - 38 }])
      await rolling()
    } finally {
      await touch('touchEnd', [])
      await session.detach()
    }
  }
  try {
    const response = await page.goto(url.href, { timeout: 60000 })
    assert.equal(response?.status(), 200)
    await page.locator('#start:enabled').waitFor({ timeout: 60000 })
    assert.equal(await page.evaluate(() => typeof window.qa), 'undefined')
    report.label = await page.locator('#intro footer').innerText()
    assert.match(report.label, /虚构|示意/)
    await snap('intro')
    await click('#chooseCity')
    await page.locator('.cs-atlas').waitFor()
    report.stops = await page.locator('.cs-stop-list button span').allTextContents()
    assert.equal(report.stops.length, 43)
    assert.equal(new Set(report.stops).size, 43)
    for (const name of ['文峰广场', '红旗街', '邮政钟楼', '百货大楼'])
      assert.ok(report.stops.includes(name))
    await snap('map')
    if (!mobile) {
      await press('Escape')
      await click('#start')
      await visible('#loc', '步行')
      await hold('w', () => visible('#prompt', '包子铺'))
      await press('e')
      await click('#buy')
      await visible('#bag', /背包\s*1\s*·\s*¥\s*34/)
      report.purchase = await page.locator('#bag').innerText()
      await snap('breakfast')
      await press('m')
    }
    await jump('常山大桥', 'car')
    await snap('bridge')
    if (mobile) await touchDrive()
    else await hold('w', rolling)
    await stopped()
    const bird = () => (mobile ? click('#skyCity') : press('v'))
    await bird()
    await visible('#skyCity', '回街面')
    await snap('bird')
    await bird()
    await visible('#skyCity', '鸟瞰')
    await click('#mapCity')
    await jump('北门老街', 'walk')
    await snap('gate')
    for (const [key, name] of [
      ['post', '邮政钟楼'],
      ['wenfeng', '文峰广场'],
      ['oldtown', '红旗街'],
      ['corner', '百货大楼'],
      ['tashanGate', '塔山公园大门'],
      ['lize', '里择祠'],
      ['expo', '文化博览中心'],
      ['tangxi', '傥溪桥'],
      ['huayan', '华严寺'],
      ['gym', '紫港体育馆'],
      ['cheng', '程氏民居'],
      ['sedan', '大街花轿行'],
    ]) {
      await click('#mapCity')
      await jump(name, 'walk')
      await visible('#loc', name)
      await snap(key)
    }
    await click('#mapCity')
    await choose('常山站')
    await visible('.cs-km', '沿路')
    await click('.cs-navigate')
    await visible('.cs-way', '常山站')
    await snap('guide')
    assert.deepEqual(issues, [])
  } catch (error) {
    await page.screenshot({ path: dir + id + '-failure.jpg' }).catch(() => {})
    throw error
  } finally {
    await page.close()
  }
}

try {
  await check(false)
  await check(true)
  assert.deepEqual(issues, [])
  console.log('PASS public city on desktop and simulated touch')
} finally {
  fs.writeFileSync(dir + 'smoke.json', JSON.stringify({ base, runs, issues }, null, 2))
  await browser.close()
}
