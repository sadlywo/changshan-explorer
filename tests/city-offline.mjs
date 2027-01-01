import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const output = 'output/playwright/' + (process.env.RUN || 'urban-offline') + '/'
fs.mkdirSync(output, { recursive: true })
const url = pathToFileURL(
  process.env.OFFLINE_HTML ||
    (fs.existsSync('tools/geo/play.mjs')
      ? 'output/常山漫游_城区版.html'
      : 'output/常山漫游_离线试玩.html'),
).href
const b = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
const issues = []
try {
  for (const mobile of [true, false]) {
    const viewport = mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 }
    const p = await b.newPage({ viewport, hasTouch: mobile, isMobile: mobile, offline: true })
    p.on('request', (r) => {
      if (r.url().startsWith('http')) issues.push(r.url())
    })
    p.on('pageerror', (e) => issues.push(e.message))
    const snap = async (name) => {
      await p.waitForTimeout(550)
      await p.screenshot({ path: output + (mobile ? 'm-' : 'd-') + name + '.jpg', quality: 90 })
    }
    const click = async (selector) =>
      mobile ? p.tap(selector, { timeout: 5500 }) : p.click(selector, { timeout: 5500 })
    await p.goto(url)
    await p.waitForSelector('#start:enabled', { timeout: 50000 })
    await snap('intro')
    if (!mobile) {
      for (let i = 1; i <= 4; i++) {
        await click('#vistaCity')
        await snap('vista-' + i)
      }
      await click('#sun')
      await click('#vistaCity')
      await snap('dusk')
      await click('#sun')
    }
    await click('#chooseCity')
    await snap('map')
    const dest = p.locator('.cs-stop-list button').nth(4)
    if (mobile) await dest.tap()
    else await dest.click()
    await click('[data-mode=walk]')
    await click('.cs-jump')
    await p.waitForSelector('#hud:visible')
    await snap('gate')
    if (mobile) {
      const stick = await p.locator('#stick').boundingBox()
      assert.ok(stick)
      const c = await p.context().newCDPSession(p)
      const x = stick.x + stick.width / 2,
        y = stick.y + stick.height / 2
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 49 }] })
      await p.waitForTimeout(1550)
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await click('#skyCity')
      await snap('bird')
      await click('#skyCity')
    } else {
      await p.keyboard.down('Shift')
      await p.keyboard.down('w')
      await p.waitForTimeout(8850)
      await p.keyboard.up('w')
      await p.keyboard.up('Shift')
      await snap('lane')
    }
    await click('#mapCity')
    await click('.cs-stop-list button:nth-child(12)')
    await click('[data-mode=car]')
    await click('.cs-jump')
    await p.waitForFunction(() => document.querySelector('#loc').innerText.includes('驾车'), null, {
      timeout: 5000,
    })
    await snap('station')
    console.log(viewport, await p.locator('#loc').innerText())
    await p.close()
  }
  assert.deepEqual(issues, [])
  console.log('PASS file offline, mobile and desktop')
} finally {
  await b.close()
}
