import assert from 'node:assert/strict'
import { boot, issues } from './edge.mjs'

for (const touch of [false, true]) {
  const { page: p, browser, snap } = await boot(touch)
  try {
    const choose = async (selector) => {
      if (touch) await p.tap(selector)
      else await p.click(selector)
    }
    await choose('#start')
    const pause = async () => {
      if (touch) await p.tap('#pause')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('#rain')
    }
    await pause()
    await snap(touch ? 'mobile-time' : 'desktop-time')
    await choose('#rain')
    await p.waitForTimeout(600)
    await snap(touch ? 'mobile-rain' : 'desktop-rain')
    assert.ok(await p.evaluate(() => qa.s.rain))
    await pause()
    await choose('#afterdark')
    await p.waitForTimeout(550)
    await snap(touch ? 'mobile-night' : 'desktop-night')
    await p.reload()
    await p.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 50000 })
    assert.deepEqual(await p.evaluate(() => [qa.s.rain, Math.floor(qa.s.hour)]), [true, 20])
    await choose('#start')
    await pause()
    await choose('#midday')
    assert.deepEqual(await p.evaluate(() => [qa.s.day, Math.floor(qa.s.hour)]), [2, 12])
    await pause()
    await choose('#rain')
    assert.equal(await p.evaluate(() => qa.s.rain), false)
    const runs = await p.evaluate(() => {
      const out = []
      for (const mode of ['bike', 'car']) {
        const results = []
        for (const rain of [false, true]) {
          if (!qa.jump(0, mode)) throw Error('no vehicle')
          qa.s.rain = rain
          qa.v.speed = 5
          const start = qa.drive.pos().x
          for (let j = 0; j < 98; j++) qa.drive.tick(1 / 60, 0, 0, false, true)
          results.push(qa.drive.pos().x - start)
        }
        out.push(results)
      }
      return out
    })
    for (const [dry, wet] of runs)
      assert.ok(dry > 1 && wet > dry * 1.12 && wet < dry * 1.4, JSON.stringify(runs))
    console.log(touch ? 'touch' : 'desktop', 'rain, night, reload, noon, clear, brakes', runs)
    assert.deepEqual(issues, [])
  } finally {
    await browser.close()
  }
}
